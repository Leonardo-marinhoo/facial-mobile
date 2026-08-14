package com.facialmobile.facial

import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.util.Base64
import android.util.Log
import androidx.exifinterface.media.ExifInterface
import com.facialmobile.BuildConfig
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONArray
import org.opencv.android.OpenCVLoader
import org.opencv.android.Utils
import org.opencv.core.Core
import org.opencv.core.Mat
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import org.opencv.objdetect.FaceDetectorYN
import org.opencv.objdetect.FaceRecognizerSF
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.sqrt

class FacialRecognitionModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private var detector: FaceDetectorYN? = null
  private var recognizer: FaceRecognizerSF? = null
  private val detectionThreshold = BuildConfig.FACE_DETECTION_THRESHOLD
    .toFloatOrNull()
    ?.takeIf { it > 0f && it <= 1f }
    ?: 0.90f
  override fun getName() = "FacialRecognition"

  @ReactMethod
  fun analyze(path: String, employeesJson: String, expectedPose: String?, promise: Promise) {
    Thread {
      try {
        ensureModels()
        val imagePath = path.removePrefix("file://")
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(imagePath, bounds)
        var sampleSize = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / sampleSize > 1280) sampleSize *= 2
        val decoded = BitmapFactory.decodeFile(imagePath, BitmapFactory.Options().apply { inSampleSize = sampleSize }) ?: error("Imagem inválida")
        val orientation = ExifInterface(imagePath).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        val rotation = when (orientation) {
          ExifInterface.ORIENTATION_ROTATE_90, ExifInterface.ORIENTATION_TRANSPOSE -> 90f
          ExifInterface.ORIENTATION_ROTATE_180, ExifInterface.ORIENTATION_FLIP_VERTICAL -> 180f
          ExifInterface.ORIENTATION_ROTATE_270, ExifInterface.ORIENTATION_TRANSVERSE -> 270f
          else -> 0f
        }
        val bitmap = if (rotation == 0f) decoded else android.graphics.Bitmap.createBitmap(
          decoded, 0, 0, decoded.width, decoded.height, Matrix().apply { postRotate(rotation) }, true
        )
        val rgba = Mat(); Utils.bitmapToMat(bitmap, rgba)
        val image = Mat(); Imgproc.cvtColor(rgba, image, Imgproc.COLOR_RGBA2BGR)
        detector!!.inputSize = Size(image.cols().toDouble(), image.rows().toDouble())
        val faces = Mat(); detector!!.detect(image, faces)
        if (faces.rows() == 0) return@Thread promise.resolve(result("no_face"))
        if (faces.rows() > 1) return@Thread promise.resolve(result("multiple_faces"))
        val face = faces.row(0)
        val width = face.get(0, 2)[0]; val height = face.get(0, 3)[0]
        if (width < 100 || height < 100) return@Thread promise.resolve(result("small_face"))
        val pose = estimatePose(face)
        if (!expectedPose.isNullOrBlank() && expectedPose != pose) return@Thread promise.resolve(result("wrong_pose", pose = pose))
        val aligned = Mat(); recognizer!!.alignCrop(image, face, aligned)
        val feature = Mat(); recognizer!!.feature(aligned, feature)
        val values = FloatArray(feature.total().toInt()); feature.get(0, 0, values)
        normalize(values)
        val employees = JSONArray(employeesJson); var bestId: String? = null; var best = -1.0
        var modelName = "SFace"; var modelVersion = "2021dec"
        for (i in 0 until employees.length()) {
          val employee = employees.getJSONObject(i); val embeddings = employee.optJSONArray("embeddings") ?: continue
          for (j in 0 until embeddings.length()) {
            val embedding = embeddings.getJSONObject(j); val candidate = decode(embedding.getString("vector_base64"))
            if (candidate.size != values.size) continue
            val score = cosine(values, candidate)
            if (score > best) { best = score; bestId = employee.getString("id"); modelName = embedding.optString("model_name", modelName); modelVersion = embedding.optString("model_version", modelVersion) }
          }
        }
        val threshold = 0.55
        promise.resolve(if (bestId != null && best >= threshold) result("matched", bestId, best, modelName, modelVersion, pose) else result("unknown", pose = pose))
      } catch (error: Throwable) { Log.e("FacialRecognition", "Falha ao analisar rosto", error); promise.reject("FACIAL_ANALYSIS_FAILED", error.message ?: error.javaClass.simpleName, error) }
    }.start()
  }

  private fun ensureModels() {
    if (detector != null) return
    check(OpenCVLoader.initLocal()) { "OpenCV não inicializou" }
    val yunet = assetFile("face_detection_yunet_2023mar.onnx"); val sface = assetFile("face_recognition_sface_2021dec.onnx")
    detector = FaceDetectorYN.create(yunet.absolutePath, "", Size(320.0, 320.0), detectionThreshold, 0.3f, 5000)
    recognizer = FaceRecognizerSF.create(sface.absolutePath, "")
  }
  private fun assetFile(name: String): File { val target=File(context.filesDir,name); if(!target.exists()) context.assets.open("facial/$name").use{input->target.outputStream().use{input.copyTo(it)}}; return target }
  private fun estimatePose(face: Mat): String {
    fun value(column: Int) = face.get(0, column)?.firstOrNull() ?: error("Landmark facial ausente na coluna $column")
    val leftEyeX = value(4); val leftEyeY = value(5)
    val rightEyeX = value(6); val rightEyeY = value(7)
    val noseX = value(8); val noseY = value(9)
    val mouthLeftY = value(11); val mouthRightY = value(13)
    val eyeMidX = (leftEyeX + rightEyeX) / 2
    val eyeSpan = kotlin.math.abs(rightEyeX - leftEyeX).coerceAtLeast(1.0)
    val horizontal = (noseX - eyeMidX) / eyeSpan
    val eyeY = (leftEyeY + rightEyeY) / 2
    val mouthY = (mouthLeftY + mouthRightY) / 2
    val vertical = (noseY - eyeY) / (mouthY - eyeY).coerceAtLeast(1.0)
    return when { horizontal > .12 -> "right"; horizontal < -.12 -> "left"; vertical < .42 -> "up"; vertical > .62 -> "down"; else -> "straight" }
  }
  private fun normalize(v: FloatArray){var norm=0.0;for(x in v)norm+=x*x;norm=sqrt(norm);if(norm>0)for(i in v.indices)v[i]=(v[i]/norm).toFloat()}
  private fun decode(value:String):FloatArray{val bytes=Base64.decode(value,Base64.NO_WRAP);val buffer=ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);return FloatArray(bytes.size/4){buffer.float}}
  private fun cosine(a:FloatArray,b:FloatArray):Double{var sum=0.0;for(i in a.indices)sum+=a[i]*b[i];return sum}
  private fun result(status:String,employeeId:String?=null,similarity:Double?=null,modelName:String?=null,modelVersion:String?=null,pose:String?=null)=Arguments.createMap().apply{putString("status",status);employeeId?.let{putString("employee_id",it)};similarity?.let{putDouble("similarity",it)};modelName?.let{putString("model_name",it)};modelVersion?.let{putString("model_version",it)};pose?.let{putString("pose",it)}}
}

# Facial Point Mobile

Aplicativo Android para cadastro online e registro de ponto facial online/offline. Fotos nunca são persistidas; somente embeddings e batidas ficam no SQLite criptografado.

## Configuração

1. Copie `.env.example` para `.env` e use o IP da máquina, por exemplo `API_BASE_URL=http://192.168.0.10:8000`.
2. Inicie Laravel ouvindo na rede: `php artisan serve --host=0.0.0.0 --port=8000`.
3. O Laravel deve alcançar o serviço Python configurado internamente.
4. No Windows, use JDK 17: `$env:JAVA_HOME='C:\Program Files\Java\jdk-17'`.

Para USB, mantenha `API_BASE_URL=http://127.0.0.1:8000` e execute:

```powershell
adb reverse tcp:8000 tcp:8000
```

## Comandos

```powershell
npm install
npm run doctor
npm run android
npm run build:debug
npm run install:debug
```

Em caminhos longos no Windows, o CMake pode exceder o limite. Crie um junction curto e compile por ele:

```powershell
New-Item -ItemType Junction -Path C:\Users\SEU_USUARIO\fp -Target C:\CAMINHO\PARA\facial-point
cd C:\Users\SEU_USUARIO\fp\facial-mobile
npm run build:debug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

O build debug permite HTTP local. O release bloqueia tráfego sem HTTPS.

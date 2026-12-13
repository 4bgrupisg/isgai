@echo off
chcp 65001 >nul
title 4BGrup ISG - Android APK Derleyici
echo =====================================================================
echo   4BGRUP IS SAGLIGI VE GUVENLIGI - ANDROID .APK DERLEME KOMUTU
echo =====================================================================
echo.
if exist gradlew.bat (
    call gradlew.bat assembleDebug
    echo.
    echo APK HAZIR: app\build\outputs\apk\debug\app-debug.apk
    explorer "app\build\outputs\apk\debug"
) else (
    where gradle >nul 2>nul
    if %errorlevel% equ 0 (
        call gradle assembleDebug
        explorer "app\build\outputs\apk\debug"
    ) else (
        echo Lutfen bu klasoru Android Studio'da "File -> Open" ile acip
        echo ust menuden "Build -> Build Bundle(s) / APK(s) -> Build APK(s)" tiklayin.
    )
)
pause

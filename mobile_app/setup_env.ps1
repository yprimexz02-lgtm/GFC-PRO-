$jdkPath = "C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot"
$sdkPath = "$env:LOCALAPPDATA\Android\Sdk"

Write-Host "Setting JAVA_HOME to $jdkPath"
[System.Environment]::SetEnvironmentVariable("JAVA_HOME", $jdkPath, [System.EnvironmentVariableTarget]::User)

Write-Host "Setting ANDROID_HOME to $sdkPath"
[System.Environment]::SetEnvironmentVariable("ANDROID_HOME", $sdkPath, [System.EnvironmentVariableTarget]::User)

$currentPath = [System.Environment]::GetEnvironmentVariable("Path", [System.EnvironmentVariableTarget]::User)
$newPathEntries = "$jdkPath\bin;$sdkPath\platform-tools;$sdkPath\emulator;$sdkPath\cmdline-tools\latest\bin"

if ($currentPath -notlike "*$jdkPath*") {
    Write-Host "Adding JDK and Android SDK to Path"
    [System.Environment]::SetEnvironmentVariable("Path", "$currentPath;$newPathEntries", [System.EnvironmentVariableTarget]::User)
}

Write-Host "Environment variables updated. Please restart your terminal or computer for changes to take effect."

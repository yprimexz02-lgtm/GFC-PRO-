# GFC Pro Driver - Mobile Build Guide

Este diretório contém o projeto React Native para gerar o APK.

## Como gerar o APK (Passo a Passo)

### 1. Preparação
Certifique-se de ter o Node.js e o Android Studio instalados e configurados no seu PC.

### 2. Instalar Dependências
Abra o terminal nesta pasta (`mobile_app`) e rode:
```bash
npm install
```

### 3. Gerar Projeto Android (Prebuild)
Isso vai criar a pasta `android` baseada na configuração do Expo:
```bash
npx expo prebuild
```

### 4. Instalar Módulos Nativos (AutoPilot)
Rode este script para injetar o código do Robô (AutoPilot) dentro do projeto Android recém-criado:
```bash
node install_native.js
```

### 5. Configuração Manual Final (Importante!)
O script acima faz quase tudo, mas para garantir, abra o arquivo:
`android/app/src/main/java/com/gfcpro/driver/MainApplication.kt` (ou .java).

Procure o método `getPackages()` e adicione manualmente o pacote se não estiver lá:
```java
// Adicione esta linha na lista de pacotes retornados:
packages.add(new AutoPilotPackage()); 
// ou em Kotlin:
// packages.add(AutoPilotPackage())
```

### 6. Rodar o App
Conecte seu celular via USB (com Depuração USB ativa) ou abra o Emulador e rode:
```bash
npx expo run:android
```
Isso vai compilar o APK e instalar no seu aparelho.

---
**Observação:** O código fonte do Robô está em `native_src/`. Se precisar alterar a lógica de clique ou leitura, edite os arquivos lá e rode o `node install_native.js` novamente.

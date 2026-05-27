# Groq Roblox Proxy

Proxy simples para o Roblox conversar com a Groq sem colocar a API key dentro do jogo.

## Rodar no Windows PowerShell

```powershell
$env:GROQ_API_KEY="cole_sua_key_aqui"
node server.js
```

O servidor abre em:

```text
http://127.0.0.1:8787
```

Teste no navegador:

```text
http://127.0.0.1:8787/health
```

No Roblox Studio, use:

```lua
local AI_PROXY_URL = "http://127.0.0.1:8787/chat"
```

Para jogo publicado, `localhost` nao funciona para jogadores. Publique esse proxy em um servico como Render, Railway, Fly.io, Vercel/Serverless ou VPS, e troque a URL no Roblox pela URL publica HTTPS.

## Ligar automaticamente no Windows

Rode uma vez:

```powershell
powershell -ExecutionPolicy Bypass -File .\install-startup-task.ps1
```

Ele vai pedir sua `GROQ_API_KEY`, salvar no ambiente do seu usuario do Windows e criar uma tarefa chamada `CodexGroqRobloxProxy`.

Depois disso, o proxy inicia automaticamente quando voce entrar no Windows.

Para remover:

```powershell
powershell -ExecutionPolicy Bypass -File .\uninstall-startup-task.ps1
```

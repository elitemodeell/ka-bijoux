# Checklist de reteste de autenticação — KA Bijoux Android v1.1.0 (5)

> Checklist histórico encerrado. A homologação equivalente do release final `versionCode 9` foi concluída e aprovada em aparelho Android real em 03/08/2026.

APK: `mobile/dist/KA-Bijoux-1.1.0-vc5-auth-arm64.apk`

## Preparação

- Instalar a APK release no aparelho Android real.
- Confirmar na tela de informações do app a versão 1.1.0.
- Usar uma conta de teste autorizada e conexão de produção, sem realizar cobrança.

## Login e teclado

- Tocar no e-mail e digitar continuamente, sem perda de foco.
- Usar **Próximo** e confirmar que o foco vai para a senha.
- Digitar a senha continuamente e alternar mostrar/ocultar.
- Confirmar que o teclado não abre e fecha sozinho.
- Enviar pelo botão **Entrar** e pela ação **Concluir** do teclado.
- Validar credenciais inválidas, ausência de rede e bloqueio por tentativas excessivas.

## Cadastro

- Validar nome vazio ou curto.
- Validar e-mail inválido e transformação para minúsculas.
- Validar telefone com DDD e sua formatação.
- Validar senha curta e senhas diferentes.
- Confirmar que não prossegue sem aceitar Termos e Privacidade.
- Abrir Termos de Uso e Política de Privacidade e voltar ao app.
- Criar uma conta de teste e confirmar a tela explícita de sucesso.
- Tocar em **Continuar para a loja** e confirmar a sessão ativa.

O cadastro atual não exige confirmação por e-mail: o backend cria a conta e emite a sessão na mesma resposta.

## Recuperação

- Solicitar recuperação para um e-mail de teste autorizado.
- Confirmar a mensagem genérica, sem indicar se a conta existe.
- Conferir o recebimento do código de 6 dígitos.
- Testar código inválido e código expirado.
- Alternar mostrar/ocultar nas duas novas senhas.
- Redefinir a senha e confirmar a tela de sucesso.
- Entrar com a nova senha.

## Interface e persistência

- Confirmar presença de Google e e-mail e ausência de métodos não suportados e impressão digital.
- Testar o botão voltar em todas as telas.
- Fechar totalmente o app e abrir novamente.
- Confirmar persistência da sessão e depois validar o logout.

## Critério de aprovação

Aprovar somente se não houver perda de foco, os campos aceitarem digitação contínua, todos os retornos forem claros e o ciclo cadastro/login/recuperação funcionar no aparelho real.

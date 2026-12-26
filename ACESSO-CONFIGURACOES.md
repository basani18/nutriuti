# Acesso Google, configurações e dispositivos

## Estado atual

A tela inicial apresenta entrada pelo Google e uso local sem conta. O fluxo Google usa a biblioteca oficial `@supabase/supabase-js`, com PKCE e validação da identidade retornada pelo serviço. O modo local é uma alternativa explícita para uso offline e não simula uma conta Google. A conta identifica a sessão, enquanto o cofre continua protegido pela sua própria senha. Não há envio, sincronização ou leitura de prontuários no Supabase ou no Google.

Projeto de autenticação criado: **NutriUTI**, referência `kxjszpdubxpidgglzcuz`, região São Paulo, na organização escolhida pelo usuário. A URL e a chave publicável estão em `apps/web/.env.local`, ignorado pelo Git. Não há chave secreta ou `service_role` no frontend. Após autorização explícita do responsável, o provedor Google foi ativado e salvo no painel. A consulta ao endpoint público confirmou `autenticacaoAcessivel: true` e `googleHabilitado: true`.

O botão Continuar com Google está habilitado (`VITE_GOOGLE_AUTH_ENABLED=true`) no desenvolvimento e na compilação publicada. O login real foi validado no Chrome em `http://127.0.0.1:5173/` e em [NutriUTI publicado](https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/): seleção de conta no Google, retorno ao endereço correspondente e indicação Conta Google conectada nas configurações. O modo local permanece utilizável.

Configuração externa já realizada nos consoles:

- Supabase: Site URL de produção `https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/`. Redirect URLs explícitos de produção e de desenvolvimento (`http://127.0.0.1:5173/`), sem curingas.
- Google Cloud: criado o projeto dedicado **NutriUTI**, ID `nutriuti`. Identidade do aplicativo concluída, com público Externo e contato administrativo. A política de dados de usuários das APIs do Google foi aceita após autorização explícita do responsável.
- Cliente Web `NutriUTI Web local` criado pelo responsável, confirmado na lista de clientes do Google Cloud. O formulário preparado usava origem `http://127.0.0.1:5173` e callback `https://kxjszpdubxpidgglzcuz.supabase.co/auth/v1/callback`.
- Client ID e Client Secret cadastrados pelo responsável no Supabase. O segredo não foi extraído nem incluído nos arquivos do projeto durante a verificação. O provedor está ativo e a flag local está em `true`.

Teste real concluído após o responsável salvar o novo segredo: uma aba separada restaurou uma sessão Google válida; em seguida, Sair e voltar ao início encerrou a sessão e exibiu a tela de entrada. Continuar com Google abriu o seletor de contas do Google; a conta já utilizada foi selecionada e o navegador retornou ao NutriUTI. Configurações voltou a mostrar Conta Google conectada. O aplicativo foi deixado autenticado nessa tela. Não foram preenchidos nem enviados dados de pacientes durante o teste.

## Configuração OAuth e manutenção

1. A identidade do aplicativo e o cliente dedicado do tipo aplicação Web já foram criados no [Google Auth Platform do NutriUTI](https://console.cloud.google.com/auth/overview?project=nutriuti). O fluxo solicita apenas `openid`, email e perfil.
2. Cadastre como origem de desenvolvimento `http://127.0.0.1:5173`. Cadastre também `http://localhost:5173` somente se esse endereço for utilizado. Uma publicação futura requer seu domínio HTTPS real.
3. A URI de retorno autorizada no Google deve ser exatamente `https://kxjszpdubxpidgglzcuz.supabase.co/auth/v1/callback`.
4. No [provedor Google do projeto NutriUTI](https://supabase.com/dashboard/project/kxjszpdubxpidgglzcuz/auth/providers?provider=Google), Client ID, Client Secret e ativação estão salvos e foram validados pelo login real. Em futuras trocas, **insira o segredo diretamente no painel Supabase; não o envie no chat, não o salve em variáveis `VITE_*` e não o coloque no repositório.**
5. A [configuração de URLs do Auth](https://supabase.com/dashboard/project/kxjszpdubxpidgglzcuz/auth/url-configuration) já tem a Site URL de produção e os retornos explícitos de produção e desenvolvimento salvos. Inclua `http://localhost:5173/` apenas se for utilizado. Evite curingas em produção. O retorno do aplicativo e o callback Supabase do passo 3 são URLs diferentes.
6. Execute `node apps/web/scripts/check-auth-settings.mjs`. O resultado deve indicar `googleHabilitado: true`. O script valida o formato da resposta e imprime somente estados da configuração pública.
7. `VITE_GOOGLE_AUTH_ENABLED=true` já foi aplicado em `apps/web/.env.local`, o desenvolvimento recarregou a configuração e uma nova compilação foi gerada. Após alterações de credenciais, domínio ou URLs, repita o teste completo de ida/retorno. Se o aplicativo Google estiver em modo de teste, confira a lista de usuários de teste.

Essa etapa requer acesso do responsável aos consoles e a inserção de credenciais no provedor. A criação do projeto Supabase por si só não cria nem habilita o cliente OAuth Google.

Referências oficiais consultadas: [Google no Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [signInWithOAuth](https://supabase.com/docs/reference/javascript/auth-signinwithoauth) e [URLs de redirecionamento](https://supabase.com/docs/guides/auth/redirect-urls).

## Aparência e configurações

Configurações disponíveis no próprio aplicativo:

- Tema claro, escuro ou seguindo o sistema, inclusive na tela de entrada.
- Texto padrão ou ampliado.
- Densidade confortável ou compacta.
- Redução de movimentos/transições.
- Estado da conta, entrada Google e saída para a tela inicial.
- Atalho para cofre e backups e indicação de funcionamento offline.

Somente essas preferências de apresentação são armazenadas na chave `nutriuti.preferencias.v1`. Dados clínicos continuam no cofre cifrado. Preferências inválidas ou armazenamento indisponível resultam em valores seguros e uso na sessão. A saída limpa os dados abertos da memória e pede confirmação antes de descartar rascunhos não salvos; não apaga o cofre.

## Celulares, tablets e notebooks

A navegação fica na lateral em telas amplas, no topo em tablets e na parte inferior em celulares. Os formulários e as configurações se reorganizam por largura. Texto ampliado, alvos de toque e redução de movimento são tratados nas folhas de estilo. A adaptação é web/PWA; não foi criado um pacote nativo Capacitor ou Tauri.

Para abrir em outros dispositivos, use [o endereço HTTPS publicado](https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/); `127.0.0.1` se refere ao próprio dispositivo e não ao computador de desenvolvimento. O servidor local de desenvolvimento permanece limitado a loopback. Após a primeira abertura da compilação e a indicação de offline disponível, o shell do aplicativo e os cálculos podem reabrir pelo cache. O login Google exige conexão; o modo local mantém o acesso aos cálculos e ao cofre cifrado sem simular uma identidade autenticada. O cofre depende da origem e do navegador: registros do endereço local não aparecem automaticamente no endereço publicado, e o login Google não sincroniza prontuários entre dispositivos.

## Verificação

Testes cobrem parsing de preferências, resolução de tema do sistema, projeção/validação da identidade, recusa de configurações de chave incompatíveis com o frontend e mensagens de erro sem copiar respostas cruas do serviço. O fluxo clínico e sua suíte de cálculos permanecem testados separadamente. As dependências de autenticação e validação foram fixadas em versões exatas no manifesto e no lockfile.

Última validação automatizada da ativação: lint, TypeScript e build passaram; 255 testes passaram em 8 arquivos. A publicação gerou uma nova compilação de produção com sucesso. A verificação no navegador confirmou restauração de sessão, saída para a tela inicial, nova entrada pelo Google e retorno autenticado no endereço local; também confirmou entrada pelo Google e retorno autenticado no endereço HTTPS publicado. As telas públicas foram verificadas em larguras de 390, 820 e 1366 pixels. O teste de autenticação cobre a conta utilizada; acesso por outras contas depende da configuração de público do cliente Google.

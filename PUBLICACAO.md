# Publicação do NutriUTI

Código-fonte: [basani18/nutriuti](https://github.com/basani18/nutriuti), repositório público no GitHub. A branch principal é `main`. Configurações `.env`, dependências, builds, logs e o checkout de hospedagem em `publication/` ficam fora do versionamento. O arquivo `apps/web/.env.example` documenta as variáveis necessárias sem credenciais.

Endereço público HTTPS: https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/

Publicado inicialmente em 25/12/2026 pelo plugin Sites, com hospedagem Cloudflare. Atualizado para o motor 2.2.0 em 26/12/2026. O usuário escolheu explicitamente link público, mantendo login Google e modo local. A página abre sem exigir conta ChatGPT. Não há domínio personalizado configurado.

## Identificação da versão publicada

- Site: `appgprj_6b2e615a4ce08191a67b13ad52fe4a93`.
- Versão atual: `appgprj_6b2e615a4ce08191a67b13ad52fe4a93~appgver_42decd73533881919b9861d1996ffed8` (versão publicada 2).
- Deployment atual: `appgdep_6b30050c89348191aae1663e9cb46792`, estado `succeeded`.
- Commit do checkout de publicação: `b193c6ee136e3d6fb3d4823ed98300ec5c052b6f`.
- Checkout isolado: `publication/nutriuti`; manifesto `publication/nutriuti/.openai/hosting.json` com diretório estático `dist`.
- Pacote enviado: `publication/nutriuti-release-2.2.0.tar.gz`, produzido pelo helper oficial Sites. O pacote de deploy contém apenas o manifesto da hospedagem e os arquivos estáticos compilados.

O código principal continua na raiz deste workspace. O checkout de publicação contém uma cópia selecionada do código e uma configuração de produção apenas com URL Supabase, chave publicável e flag Google. Arquivos `.env.local`, logs, dependências, segredos Google e dados de prontuários não foram copiados. Tokens do repositório de hospedagem foram usados somente na sessão, via entrada padrão do helper.

## Autenticação

Projeto Supabase: `kxjszpdubxpidgglzcuz`.

- Site URL: `https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/`.
- Redirect URL de produção: `https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/`.
- Redirect URL local preservado: `http://127.0.0.1:5173/`.
- Callback do cliente Google: `https://kxjszpdubxpidgglzcuz.supabase.co/auth/v1/callback`.

O aplicativo calcula o retorno com sua origem atual. O callback registrado no Google permanece no Supabase; o novo domínio foi registrado como retorno permitido no Supabase. O teste de produção selecionou a conta já usada no desenvolvimento, retornou ao domínio público e exibiu Conta Google conectada nas configurações. Não foram alterados Client ID, Client Secret ou escopos durante a publicação.

## Verificação

A compilação de produção passou. O deployment retornou sucesso. A abertura pública mostrou login Google habilitado e modo local. No navegador, a interface foi inspecionada em 390 × 844, 820 × 1180 e 1366 × 900 pixels, com navegação inferior no celular, superior no tablet e lateral no notebook. Trata-se de simulação por largura; não de teste em aparelhos físicos. A indicação Offline disponível apareceu na versão publicada.

Na atualização 2.2.0 passaram 309 testes, lint, TypeScript e build. O endereço público foi aberto e os novos períodos antropométricos, água fora da fórmula, eletrólitos renais e as três opções de Destro foram confirmados. Em 390 pixels, os campos de data/hora foram conferidos em largura inteira e sem transbordamento horizontal. O controle específico para diabéticos não faz parte desta versão. Detalhes e referências em [UPGRADES-ACOMPANHAMENTO.md](UPGRADES-ACOMPANHAMENTO.md).

## Uso em dispositivos diferentes

Abra o endereço público no navegador do celular, tablet ou notebook. Quando o navegador oferecer a opção, adicione o aplicativo à tela inicial ou instale a PWA. O login Google precisa de internet.

Prontuários continuam no cofre de cada origem/navegador. O login Google identifica o acesso e não sincroniza registros. A versão pública não lê automaticamente o cofre de `127.0.0.1`, nem o cofre de outro dispositivo. Use os recursos existentes de backup criptografado quando precisar transferir registros.

## Próximas publicações

Reutilize este Site e seu projeto, sem registrar um novo. Compile o código principal, atualize o checkout de publicação com os arquivos selecionados e o conteúdo de `apps/web/dist` em seu `dist`, preservando `.openai/hosting.json`. Não copie arquivos de segredos ou dados locais. Obtenha acesso temporário novo ao mesmo repositório pelo plugin Sites e use seu helper oficial para commit, push e empacotamento. Salve a versão e publique para a audiência pública já autorizada; guarde os novos IDs de versão e deployment.

A operação de Git com rede precisou rodar fora do sandbox. A diferença de proprietário entre o checkout criado pelo sandbox e o usuário foi resolvida com `safe.directory` limitado ao processo e a esse diretório; nenhuma configuração Git global foi alterada.

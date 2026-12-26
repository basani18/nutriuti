# NutriUTI 2.1

Protótipo local de apoio à avaliação nutricional de adultos em cuidados intensivos. Interface em português do Brasil. Requer revisão por nutricionista habilitado e validação clínica/institucional antes de uso assistencial.

## Executar

Requer Node.js 22.12+ (testado com Node 24).

```powershell
npm ci
npm run dev
```

Versão publicada: [NutriUTI](https://nutriuti.rh-sa-de-e-c-3125.chatgpt.site/), com login Google e modo local. Consulte [PUBLICACAO.md](PUBLICACAO.md) para configuração e validação da hospedagem.

Motor 2.3.0: peso estimado por Rabito; altura por Rabito ou Chumlea; grau de edema depressível em 2, 4, 6 ou 8 mm. Métodos, limites, referências e cálculos conferidos em [ESTIMATIVAS-ANTROPOMETRICAS.md](ESTIMATIVAS-ANTROPOMETRICAS.md). Mantém antropometria seriada, eletrólitos renais, Destro simples e água fora da fórmula do motor 2.2.0. O controle específico para diabéticos permanece removido. Veja também [UPGRADES-ACOMPANHAMENTO.md](UPGRADES-ACOMPANHAMENTO.md).

Para desenvolver, abra http://127.0.0.1:5173. O desenvolvimento precisa do servidor ligado. Consulte [ACESSO-CONFIGURACOES.md](ACESSO-CONFIGURACOES.md) para autenticação, temas e uso em diferentes dispositivos.

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run preview -- --port 4173
```

Na versão compilada, após o indicador **Offline disponível**, o aplicativo pode reabrir sem conexão usando o cache do navegador. O cache contém apenas arquivos do aplicativo. Para instalação como aplicativo, use o recurso de instalação do navegador quando disponível. Produção exige HTTPS, exceto localhost. Não exponha o servidor de desenvolvimento à rede para atendimento clínico.

## Fluxo

1. **Paciente:** data real da avaliação, idade adulta, dia de UTI e antropometria.
2. **Metas:** método e metas definidos pelo profissional, sem valores terapêuticos pré-selecionados.
3. **Planejamento:** composição da fórmula e reservas de outras fontes para as próximas 24 h.
4. **Realizado:** todas as vias efetivamente administradas no período completo de 24 h. Zero deve ser declarado; vazio é desconhecido. Alterar dados exige nova conferência do balanço.
5. **Monitoramento:** eletrólitos e contexto renal.
6. **Nutrição:** NRS-2002, mNUTRIC, MUST e avaliação dos cinco critérios GLIM, com evidências e revisão profissional.

Gerar evolução cria um rascunho editável; copiar é uma ação separada. Confira o texto antes de assinar. A área de transferência pode ser lida por outros aplicativos.

## Prontuários e cofre

Os cálculos rápidos são transitórios. Adicionar ao prontuário registra uma cópia na sessão. **Ative o cofre e clique em Salvar cofre após alterar registros ou fórmulas** para persistir. Avaliações editadas devem ser registradas antes de salvar o cofre.

O cofre é um único arquivo cifrado no armazenamento deste navegador/origem, usando Web Crypto: AES-GCM-256, IV aleatório de 12 bytes por gravação, salt de 16 bytes e PBKDF2-HMAC-SHA-256 com 600.000 iterações. A senha precisa de 12 caracteres ou mais, não é salva e não possui recuperação. A chave derivada fica na memória enquanto o cofre está aberto. Esse mecanismo protege os dados em repouso; não protege contra dispositivo comprometido, extensões maliciosas ou acesso à sessão desbloqueada. Bloqueie manualmente ao se afastar.

Referência para a derivação da chave: [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). A implementação usa algoritmos da plataforma, sem criptografia própria.

Exporte backups criptografados e guarde a senha em local seguro. Limpar dados do navegador pode apagar o cofre. Não há servidor, sincronização, autenticação institucional ou trilha de auditoria inviolável. A restauração é permitida apenas em um perfil vazio para preservar registros existentes. Portas diferentes correspondem a origens e cofres diferentes. Conflitos detectados entre abas bloqueiam a gravação; isso não substitui um banco transacional para uso por múltiplos usuários.

## Métodos, testes e limites

Consulte [REVISAO.md](REVISAO.md), a aba Referências e `packages/calc/src/references.ts`. Fórmulas e cálculos estão no pacote `calc`, com identificador, versão e referência. Casos de regressão incluem valores conferidos por operações aritméticas explícitas.

O catálogo exige rótulo/ficha técnica e data de conferência. As avaliações preservam a composição usada. NP é registrada pelo valor energético total efetivamente administrado e seus gramas de proteína; o aplicativo não formula bolsas, eletrólitos ou soluções parenterais. A água da fórmula não representa a necessidade hídrica total.

A etapa Nutrição calcula NRS-2002 (domínios classificados pelo profissional), mNUTRIC sem IL-6 e MUST. A avaliação GLIM aplica os critérios e a graduação possíveis conforme o consenso de 2025, sem substituir revisão e diagnóstico profissional. Consulte [TRIAGENS-GLIM.md](TRIAGENS-GLIM.md) para referências, critérios operacionais, testes e compatibilidade com cofres 2.0. A queda de eletrólitos gera alerta contextual, sem diagnóstico automático de síndrome de realimentação. CKD-EPI é suprimida na instabilidade renal/TRS ou quando a estabilidade não foi confirmada, e tem limitações mesmo em pacientes críticos considerados estáveis.

Dados de pacientes não devem aparecer em logs, exemplos, testes ou serviços externos. Os testes utilizam apenas dados fictícios. O desenvolvimento desativa o encaminhamento de console do navegador ao Vite. Não há telemetria, fontes remotas, bibliotecas de analytics ou chamadas a APIs no fluxo clínico.

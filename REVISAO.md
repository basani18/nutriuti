# Revisão clínica e técnica · histórico da versão2.0

As atualizações atuais de triagens/GLIM estão em [TRIAGENS-GLIM.md](TRIAGENS-GLIM.md); acesso Google, temas e dispositivos estão em [ACESSO-CONFIGURACOES.md](ACESSO-CONFIGURACOES.md). O conteúdo abaixo registra a revisão anterior.

Revisão da implementação do arquivo nutriuti-v2.zip, com perspectiva de segurança do fluxo de nutrição intensiva de adultos. Esta revisão de software não constitui validação clínica, certificação regulatória ou parecer de um profissional habilitado.

## Achados corrigidos

| Problema original | Comportamento implementado |
| --- | --- |
| Oferta real calculada com 24 h presumidas de propofol | Planejamento usa taxa e horas previstas; balanço usa volume real em 24 h. |
| Vazios em outras fontes viravam zero | Ausências permanecem desconhecidas. O usuário pode confirmar fontes não usadas como zero e conferir o período completo. |
| Módulo proteico assumia 4 kcal por grama e confundia pó com proteína | Gramas de proteína e energia total do rótulo são informados separadamente. |
| Via oral e NP ausentes do balanço | Energia e proteína realizadas por via oral e NP entram na soma; instruções evitam repetir glicose e módulos. |
| Peso ajustado utilizava 0,25 sem referência | Referência nutricional pelo IMC 25 e ajuste 0,33, conforme ESPEN 2019, explicitamente selecionado apenas na obesidade. Peso para proteína pode ser informado separadamente. |
| Penn State sem confirmação de ventilação | Requer VM invasiva, idade, sexo, altura, volume-minuto e temperatura; versão identificada. |
| Queda isolada de fósforo rotulada como realimentação | Monitoramento de P/K/Mg e janela de cinco dias; alertas exigem interpretação clínica e não confirmam síndrome. |
| CKD-EPI exibida sem contexto de estabilidade | Resultado suprimido para instabilidade, TRS ou estabilidade desconhecida; unidade e limitações explícitas. |
| Idade pediátrica e opcionais inválidos podiam passar | Idade adulta obrigatória, parsing decimal estrito, validação de campos preenchidos, datas e seleções. |
| Histórico dependia da data de gravação | Data clínica explícita; última revisão por data; revisões anteriores preservadas. |
| Déficits confundiam registros ausentes com oferta avaliada | Apenas balanços válidos e conferidos entram na soma; dias em aberto e ausentes não viram zero. |
| Nova avaliação herdava o realizado anterior | Nova ficha limpa realizado, eletrólitos e contexto renal, exigindo dia de UTI e nova conferência. |
| Dados perdidos ao fechar ou trocar de paciente | Cofre local opcional, backups criptografados, alertas de rascunho pendente, proteção de revisões e detecção de conflito entre abas. |
| Copiar evolução era automático | Rascunho editável com método/data/versão, cópia explícita e mensagem de erro quando indisponível. |
| Interface linear extensa | Etapas, resumo lateral, busca de prontuários, tabela diária, navegação móvel, rótulos acessíveis e maior contraste. |

## Referências verificadas

- [ESPEN 2023, nutrição em UTI](https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_and_partially_revised_guideline_Clinical_nutrition_in_the_intensive_care_unit.pdf): contexto das metas e preferência por calorimetria.
- [ESPEN 2019](https://www.espen.org/files/ESPEN-Guidelines/ESPEN_guideline-on-clinical-nutrition-in-the-intensive-care-unit.pdf): definição de peso de referência e ajustado.
- [Equações preditivas, Academy of Nutrition and Dietetics](https://www.andeal.org/topic.cfm?cat=4524&menu=4311): coeficientes Penn State.
- [Mifflin et al. 1990](https://doi.org/10.1093/ajcn/51.2.241): equação simplificada utilizada dentro de Penn State.
- [ASPEN 2020](https://pubmed.ncbi.nlm.nih.gov/32115791/): variações de eletrólitos e contexto de realimentação.
- [National Kidney Foundation](https://www.kidney.org/professionals/ckd-epi-creatinine-equation-2021) e [NIDDK](https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/factors-affecting-egfr-accuracy/clinical-measurements): equação e limitações da TFG estimada.
- [GLIM / ESPEN](https://www.espen.org/images/files/ESPEN-Fact-Sheets/ESPEN-Fact-Sheet-GLIM.pdf): estrutura de evidências após triagem; diagnóstico e gravidade continuam profissionais.
- [Propofol, DailyMed](https://www.dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=76ae0147-53ad-4192-a400-c5d1760123d0&type=pdf) e [dextrose IV, DailyMed](https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=bfc4224a-2fc9-4137-b4c6-9d2d6d948413): valores energéticos das apresentações referenciadas.

## Critérios de cálculo

Meta energética = gasto medido/estimado × percentual definido. Meta proteica = peso específico ou peso de cálculo × fator proteico definido. Volume enteral = saldo energético não negativo / densidade. Velocidade calculada sem arredondamento de dose para bomba; os números exibidos são arredondados somente para leitura. Proteína complementar não modifica automaticamente o volume por equivalência calórica.

Realizado = soma das fontes declaradas. Energia de NP já inclui a energia de aminoácidos informada no total; proteína da NP é somada apenas como nutriente. Déficits são diferenças positivas em relação à meta registrada daquele dia. O acumulado representa os dias conferidos disponíveis e não infere oferta em dias ausentes. Reabrir o último balanço de uma data retira aquele dia do acumulado até nova conferência.

As faixas de entrada são barreiras técnicas contra erros de digitação, não recomendações terapêuticas. O protótipo não cobre todos os extremos antropométricos e situações especiais.

## Verificação

Comandos: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Casos incluem pesos, Penn State, CKD-EPI, decimal com vírgula, fontes ausentes, soma de vias, planejamento versus realizado, déficit por dia/revisão, janela de eletrólitos, validação do catálogo e persistência criptografada.

Conferência manual no navegador: caso fictício de 70 kg, 25 kcal/kg, 70% e 1,5 g/kg; meta de 1.225 kcal e 105 g; fórmula 1,5 kcal/mL e 60 g/L; 600 mL realizados resultam em 900 kcal e 36 g, déficit de 325 kcal e 69 g. Layout verificado em tela de 390 px. Nenhum paciente real foi utilizado.

## Limites antes do uso assistencial

É necessário validar as fórmulas, casos extremos, unidades, pertinência dos alertas e protocolo institucional com equipe habilitada. O prontuário web é um cofre local de protótipo, sem assinatura eletrônica, controle institucional de acesso, sincronização, auditoria inviolável ou integração com prontuário oficial. Não há prescrição automática de NP ou eletrólitos, correção de distúrbios, cálculo de insulina, diagnóstico automático GLIM ou autorização de dieta na instabilidade. PWA e cache não garantem retenção permanente: o navegador pode remover dados locais. O fluxo de backup deve fazer parte da validação operacional.
## Resultado da verificação final

Lint, verificação TypeScript e build de produção aprovados. Suíte automatizada com 104 testes. O fluxo offline foi verificado no navegador após interromper o servidor da versão compilada: o aplicativo reabriu pelo cache e recalculou o caso fictício. A correção do cache de módulos com cabeçalhos Origin/Vary possui teste de regressão.

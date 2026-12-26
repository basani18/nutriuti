# Triagens nutricionais e avaliação GLIM · motor 2.1.0

## Implementação

Todos os cálculos estão em `packages/calc/src/nutrition.ts`, como funções puras. Seus identificadores, versões e referências estão em `packages/calc/src/references.ts`. A interface consome os resultados sem recalcular escores ou limiares. Não há API, telemetria ou envio de dados de pacientes. Dados dos testes são fictícios.

### NRS-2002

Implementada a triagem inicial de quatro questões e a etapa final. Na inicial negativa, o resultado é explicitamente de triagem inicial: não se inventa escore final zero. As quatro questões devem ser respondidas; dados desconhecidos permanecem pendentes.

Na etapa final, o avaliador classifica o comprometimento nutricional e a gravidade da doença pela ficha clínica, registra as evidências e seleciona o maior grau aplicável em cada domínio. O sistema soma os dois domínios e o ajuste etário, discriminando os componentes. Não se atribui automaticamente grau máximo por internação na UTI. Os critérios clínicos completos são consultáveis no link da fonte.

A ficha publicada pela ESPEN em 2003 apresenta faixa de ingestão de **25–60%** para o domínio moderado. Esse valor é mantido na ajuda de classificação desta versão, inclusive sua sobreposição com a faixa leve; deve ser escolhido o maior grau aplicável. Não é realizada uma conversão automática de porcentagem de ingestão em grau NRS. A classificação deve ser conferida com a ficha e com o protocolo adotado pelo serviço.

Fonte: [Kondrup et al., ESPEN Guidelines for Nutrition Screening 2002, publicado em 2003, tabela NRS-2002](https://www.espen.org/documents/Screening.pdf).

### mNUTRIC, sem IL-6

Utiliza idade na admissão, APACHE II, SOFA original, comorbidades e tempo de internação anterior à UTI. A data e a confirmação de que são dados da admissão são obrigatórias para pontuar. Não calcula APACHE II ou SOFA a partir dos sinais vitais e exames, e não aceita sua substituição por APACHE III, qSOFA ou SOFA-2. O tempo anterior à UTI pode ter frações de dia.

As faixas são as do desenvolvimento original, com APACHE II ≥28 na maior categoria; a faixa anterior termina antes de 28. O corte para alto risco da versão sem IL-6 é ≥5. Pontuação máxima: 9. Baixo risco pelo mNUTRIC não afasta desnutrição e não dispensa avaliação na UTI. Nenhum escore altera a prescrição energética/proteica ou recomenda progressão automática.

Fontes: [Heyland et al. 2011, tabela 4](https://www.criticalcarenutrition.com/docs/NUTRIC_CC_final_pdf_dec_11.pdf), [Rahman et al. 2016, validação da versão sem IL-6](https://pubmed.ncbi.nlm.nih.gov/25698099/), [Mendes et al. 2016, validação multicêntrica do corte ≥5](https://pubmed.ncbi.nlm.nih.gov/27621112/). Limites dos instrumentos de entrada: [APACHE II original](https://pubmed.ncbi.nlm.nih.gov/3928249/) e [SOFA original](https://pubmed.ncbi.nlm.nih.gov/8844239/).

### MUST

Calcula os três componentes objetivos: IMC, perda involuntária em 3–6 meses e efeito da doença aguda. IMC exatamente 20 permanece na faixa de um ponto. Perda exatamente 5% ou 10% permanece na faixa intermediária. O efeito agudo requer doença aguda **e** ausência de ingestão por mais de cinco dias, ocorrida ou prevista; UTI isoladamente não pontua esse componente.

A avaliação exige antropometria confiável. Se houver perda involuntária, exige peso comparável e intervalo de 3–6 meses. Se o profissional afirmar que não houve perda involuntária, o componente é zero sem exigir um peso anterior fictício. As demais partes continuam obrigatórias. Não são implementados os métodos subjetivos ou medidas substitutas da BAPEN para gerar um escore objetivo sem peso/altura: nesses casos o resultado fica incompleto.

MUST é um instrumento da BAPEN. Esta implementação apresenta cálculo e referência, sem reproduzir o formulário gráfico ou suas tabelas de medidas alternativas. Fonte: [BAPEN, MUST](https://www.bapen.org.uk/pdfs/must/must_full.pdf).

## GLIM

A avaliação organiza três critérios fenotípicos e dois etiológicos. Cada componente tem estado **presente**, **ausente** ou **não avaliado**. A síntese só é concluída após avaliar os cinco componentes e documentar encaminhamento pela triagem. Se uma triagem completa não indicar risco, a avaliação pode prosseguir mediante suspeita clínica explícita e justificativa; isso não modifica o escore de triagem.

A história ponderal utiliza peso atual, peso anterior comparável, intervalo e caráter involuntário. O IMC utiliza peso/altura do paciente, não peso ideal/ajustado usado para metas. Antropometria não confirmada como confiável mantém esses critérios pendentes. Retenção hídrica deve ser avaliada pelo profissional; o programa não estima correções de edema.

A referência populacional para o IMC deve ser escolhida, sem presumir a população. Massa muscular exige método, medida/achado e referência para interpretar presença ou ausência. Inflamação e má assimilação positivas exigem evidência clínica. Não se presume inflamação por internação na UTI nem se usa albumina como critério.

A ingestão é avaliada pelo percentual real e sua duração, sem confundir o percentual da meta energética prescrita com a ingestão. Considera-se a combinação com a avaliação da assimilação gastrointestinal. O limiar de metade das necessidades inclui exatamente 50%; os períodos de uma e duas semanas exigem duração maior que 7 e 14 dias, respectivamente.

A graduação segue os fenótipos aferíveis segundo o consenso de 2025. **Não é criada gravidade para a redução muscular isolada**, pois o consenso atualizado não estabelece pontos de corte gerais para essa graduação. Na referência asiática, também não se extrapolam os cortes gerais de gravidade por IMC: utiliza-se a perda quando ela permite graduar; caso contrário a gravidade permanece indeterminada. O valor de fronteira de perda ponderal para identificação do critério é distinto da tabela de gravidade, mantendo-se a formulação de cada tabela. Não se arredonda antes de comparar os limiares.

Critérios mínimos conhecidos com algum dos cinco componentes pendente são apresentados como avaliação incompleta, sem concluir gravidade nem exclusão. A marcação de revisão profissional é explícita e é removida ao editar dados da avaliação. Não equivale a assinatura eletrônica ou a diagnóstico autônomo pelo software.

Fontes: [Cederholm et al., consenso original](https://www.espen.org/files/GLIM_criteria.pdf) e [Jensen et al., atualização GLIM de 2025, tabelas 4 e 5](https://aspenjournals.onlinelibrary.wiley.com/doi/full/10.1002/jpen.2756).

## Rastreabilidade, prontuário e texto de evolução

Os dados, as seleções, a confirmação e as evidências são gravados na ficha do prontuário. O rascunho de evolução inclui instrumento, escore/componentes, dados de admissão do mNUTRIC quando selecionado, estados dos cinco critérios, evidências e pendências. Rascunhos incompletos não são apresentados como normais. Nova avaliação diária limpa os campos de triagem e GLIM, inclusive a história de peso/intervalo que requer revisão na nova data.

Cofres existentes do motor 2.0.0 continuam aceitos. Os novos campos são adicionados vazios e a versão original de cada registro é preservada. As antigas marcações manuais de risco/fenótipo/etiologia continuam disponíveis como registro legado, mas não são convertidas em escore ou diagnóstico GLIM. Não há mudança no algoritmo de criptografia ou no formato externo do cofre. Campos ausentes indevidamente em registros do formato novo são rejeitados.

## Casos conferidos

| Caso fictício | Resultado conferido |
| --- | --- |
| NRS: nutricional 1 + doença 2 + idade 50 anos | 1 + 2 + 0 = 3, risco nutricional |
| NRS: nutricional 3 + doença 3 + idade 70 anos | 3 + 3 + 1 = 7 |
| mNUTRIC: idade50, APACHE20, SOFA6, uma comorbidade, menos de um dia antes da UTI | 1 + 2 + 1 + 0 + 0 = 4 |
| Mesmo mNUTRIC, com duas comorbidades | 1 + 2 + 1 + 1 + 0 = 5, alto risco |
| mNUTRIC: idade75, APACHE28, SOFA10, duas comorbidades, um dia antes da UTI | 2 + 3 + 2 + 1 + 1 = 9 |
| MUST: IMC18 + perda11% em3meses + efeito agudo confirmado | 2 + 2 + 2 = 6 |
| Peso anterior60kg e atual54kg | (60 − 54) / 60 × 100 = 10% |
| Atual54kg e altura170cm | 54 / 1,7² = 18,685121… kg/m² |

Os testes incluem limites imediatamente abaixo, no ponto e acima de cada corte; dia7/14 e valores fracionários; ambos os grupos etários do IMC; população asiática; perda intencional; ausência de dados; valores inválidos; negação de conclusões com critérios desconhecidos; estágio indeterminado por músculo; registro da revisão; migração e round-trip do cofre; e conteúdo do rascunho clínico. Execute `npm test`, `npm run lint`, `npm run typecheck` e `npm run build`.

As faixas técnicas de entrada servem para detectar digitação incompatível com o protótipo. A ferramenta requer validação clínica e institucional antes de uso assistencial.

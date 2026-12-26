# Acompanhamento clínico · motor 2.2.0

Registro da entrega 2.2.0. No motor 2.3.0, foram acrescentadas estimativas com aplicação explícita e graduação do edema; veja [ESTIMATIVAS-ANTROPOMETRICAS.md](ESTIMATIVAS-ANTROPOMETRICAS.md). A ausência de estimativas descrita abaixo refere-se à versão 2.2.0.

Alterações solicitadas após revisão da nutricionista. O controle específico para diabéticos foi retirado do escopo por solicitação posterior; permanece somente o Destro simples.

## Campos e uso

- Paciente: AJ (altura do joelho), CB (circunferência do braço) e CP (circunferência da panturrilha), todas em cm, em períodos de 24 h, 48 h e registros semanais repetidos. Cada registro tem data/hora, lado, edema e observações. A periodicidade foi solicitada pelo serviço; não foi atribuída como recomendação universal de uma diretriz. A agenda não estima datas a partir da admissão. AJ, CB e CP são medidas registradas: não estimam peso, altura ou massa muscular nem preenchem GLIM automaticamente.
- Monitoramento / função renal: potássio e sódio em mEq/L e data/hora de coleta. São entradas independentes dos pares basal–atual usados na avaliação de realimentação. A inclusão de eletrólitos não altera a equação CKD-EPI nem define proteína ou tratamento renal.
- Monitoramento / Destro: valor em mg/dL, data/hora e classificação clínica manual em Hipoglicêmico, Normoglicêmico ou Hiperglicêmico, além do estado inicial Não avaliado. A seleção manual não é uma meta glicêmica da UTI. Valor abaixo de 70 mg/dL gera aviso de hipoglicemia; abaixo de 54 mg/dL, aviso de nível 2. Os avisos permanecem visíveis mesmo com a avaliação nutricional incompleta. Não há registro estruturado de tipo de diabetes, esquema de insulina, dose sugerida ou painel de metas para diabéticos.
- Planejamento: Água livre fora da fórmula (mL/24 h), quantidade prevista informada pelo profissional, separada da água da fórmula. Não calcula necessidade hídrica, não altera o volume enteral e não substitui balanço hídrico. Vazio permanece desconhecido; zero é explícito.

Todos os dados são incluídos no rascunho de evolução e no cofre local. Os novos campos não são enviados ao Supabase ou à hospedagem.

## Referências clínicas

[ADA, Diabetes Care in the Hospital: Standards of Care in Diabetes—2026](https://diabetesjournals.org/care/article/49/Supplement_1/S339/163925/16-Diabetes-Care-in-the-Hospital-Standards-of), seção 16: definições de hipoglicemia abaixo de 70 mg/dL e nível 2 abaixo de 54 mg/dL. A classificação clínica escolhida pelo profissional é preservada; os limiares de hipoglicemia apenas acionam avisos para revisão imediata pela equipe, sem calcular tratamento. Referência no motor: `hipoglicemia-ada-2026`, versão 1.

[BAPEN, Nutritional Assessment](https://www.bapen.org.uk/education/nutrition-support/assessment-planning/nutritional-assessment/): acompanhamento antropométrico e interpretação contextual de medidas. A referência dá suporte ao registro de medidas; o aplicativo não aplica seus pontos de corte para inferir composição corporal. Referência no motor: `registro-antropometrico-seriado`, versão 1, com periodicidade identificada como solicitação do serviço.

## Compatibilidade e integridade

O cofre continua no formato de envelope existente. Registros de motores 2.0.0 e 2.1.0 recebem os novos campos vazios ao serem lidos, preservando seus carimbos de versão e os valores anteriores. Um registro identificado como 2.2.0 precisa ter o esquema completo. Listas antropométricas são verificadas antes da restauração, com períodos fixos de 24 h e 48 h seguidos de registros semanais. Não são executadas propriedades importadas.

Ao criar nova ficha diária, creatinina, contexto renal, sódio, potássio, suas coletas e o Destro são limpos. A série antropométrica e o planejamento, inclusive água adicional, permanecem visíveis para revisão. Dados novos preenchidos sem peso já acionam a proteção de rascunho ao sair, limpar ou conectar a conta Google.

## Verificação

309 testes passaram em 10 arquivos, além de lint e TypeScript. Foram conferidos: limites de 54 e 70 mg/dL; datas impossíveis e futuras em relação à ficha; vírgula decimal; listas inválidas; períodos semanais repetidos; cofres 2.1; round-trip cifrado dos dados novos; renovação diária sem repetir exames; e rascunho de evolução.

Caso aritmético de não regressão: 70 kg × 25 kcal/kg × 70% = 1.225 kcal; com fórmula de 1,5 kcal/mL, 816,6667 mL de dieta e 653,3333 mL de água da fórmula a 80%. Informar 250,5 mL de água fora da fórmula mantém esses resultados e registra separadamente os 250,5 mL.

A interface local foi exercitada com dados fictícios: medidas com vírgula, inclusão de uma segunda semana, água extra, sódio, potássio e Destro 65 mg/dL. O alerta apareceu mesmo sem metas nutricionais. A disposição foi inspecionada na largura de celular, sem rolagem horizontal; os campos de data/hora ocupam a linha inteira em telas pequenas.

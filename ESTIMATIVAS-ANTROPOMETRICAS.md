# Estimativas antropométricas e edema · motor 2.3.0

Na etapa Paciente, cada período antropométrico tem a seção **Estimar peso e altura**. Nenhum método vem selecionado. Os resultados só substituem peso ou altura após clicar em **Usar**. Todas as medidas são em cm; idade em anos completos na data da aferição. Medidas ausentes não viram zero.

## Equações e referências

Rabito et al., 2006, tabela 2 ([artigo original](https://doi.org/10.1590/S1415-52732006000600002), [PDF do periódico](https://periodicos.puc-campinas.edu.br/nutricao/article/download/9726/7071/35984)). S = 1 masculino, 2 feminino.

- Peso, equação V: `0,5759 × CB + 0,5263 × CA + 1,2452 × CP − 4,8689 × S − 32,9241`, em kg. CA é circunferência abdominal.
- Altura, equação VII: `63,525 − 3,237 × S − 0,06904 × idade + 1,293 × meia envergadura`, em cm.

Amostra de 368 adultos hospitalizados maiores de 18 anos, capazes de deambular; não é validação específica de UTI. Protocolo com medidas esquerdas em triplicata, usando a média. Edema/ascite, gestação/puerpério e membros amputados ou imobilizados foram exclusões. O app exige revisar aplicabilidade e bloqueia Rabito com edema informado. Ver técnica no artigo e suas referências.

Chumlea et al., 1985 ([original](https://pubmed.ncbi.nlm.nih.gov/3968366/)); coeficientes também conferidos na seção Métodos de Rabito:

- Masculino: `64,19 − 0,04 × idade + 2,02 × AJ` cm.
- Feminino: `84,88 − 0,24 × idade + 1,83 × AJ` cm.

Restrito a 60–90 anos, com revisão profissional da técnica e da transferência da população original. Não se presume aplicabilidade pela idade isolada.

## Conferência manual dos testes

| Caso | Entradas | Resultado sem arredondamento |
| --- | --- | --- |
| Rabito V, masculino | CB 30, CA 90, CP 35 | 17,277 + 47,367 + 43,582 − 4,8689 − 32,9241 = **70,433 kg** |
| Rabito V, feminino | mesmas medidas | **65,5641 kg** |
| Rabito VII, masculino | 50 anos, meia envergadura 85 | 63,525 − 3,237 − 3,452 + 109,905 = **166,741 cm** |
| Rabito VII, feminino | 70 anos, meia envergadura 80 | **155,6582 cm** |
| Chumlea, masculino | 70 anos, AJ 50 | 64,19 − 2,8 + 101 = **162,39 cm** |
| Chumlea, feminino | 70 anos, AJ 50 | 84,88 − 16,8 + 91,5 = **159,58 cm** |

As funções puras em `packages/calc/src/estimativas.ts` não arredondam. A aplicação registra uma casa decimal com vírgula e guarda ID, versão e cópia dos insumos. Os limites de entrada do app (25–350 kg, 120–230 cm, idade até 120) são limites técnicos, não faixas de validação clínica das equações.

Alterar insumos usados, sexo da ficha, contexto impeditivo ou valor aplicado invalida a origem: exige reaplicar ou informar manualmente. A aplicação limpa confirmação antropométrica GLIM, revisão GLIM e fechamento do balanço. Não preenche diagnóstico ou critério muscular GLIM.

## Edema observado

Ao selecionar retenção hídrica/edema = Sim, surge grau depressível: **1+ · 2 mm**, **2+ · 4 mm**, **3+ · 6 mm**, **4+ · 8 mm**. O padrão é não graduado/não se aplica. Ao retirar Sim, a interface limpa o grau. Não há conversão para litros nem desconto em kg. A escala é observacional e tem variabilidade entre examinadores. Fonte: [Brodovicz et al., 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC2705274/).

## Compatibilidade e verificação

O cofre aceita motores 2.0, 2.1 e 2.2, acrescentando somente campos novos vazios. Listas antropométricas antigas de oito campos são lidas sem inferir métodos ou medidas adicionais. Dados continuam locais; o login Google não recebe antropometria. Nenhuma mudança na criptografia ou no OAuth.

Testes cobrem aritmética manual, ambos os sexos, idades limítrofes, entradas inválidas, edema, técnica/aplicabilidade pendente, unidades, aplicação explícita, rastreabilidade, migração e round-trip do cofre e evolução. Executar `npm test`, `npm run lint`, `npm run typecheck` e `npm run build`.

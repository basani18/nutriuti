# NutriUTI
Apoio à decisão nutricional para adultos. Modelo A+B: cálculo rápido (nada é salvo) e prontuário.
- Fórmulas só em packages/calc, funções puras, com id, versão e referência.
- Nunca invente coeficientes. Sem fonte, pare e pergunte.
- Todo cálculo tem teste com valor conferido à mão.
- pt-BR, vírgula decimal, offline, acessível.
- Nenhum dado de paciente em logs ou serviços externos.
## Próximas tarefas (uma por vez)
1. Completar antropometria, energia, enteral, parenteral, monitoramento, triagens e GLIM.
2. Persistir pacientes em SQLite criptografado (hoje ficam só na memória).
3. PWA offline; depois Capacitor (celular) e Tauri (computador).

# Controle pessoal de trabalho freelancer

Vocabulário do controle de horas, organização de tarefas e cobrança de trabalho freelancer.

## Linguagem

**Cliente**:
Pessoa ou empresa à qual pertencem um ou mais projetos.

**Projeto**:
Trabalho freelancer associado a um único cliente, com valor de hora e moeda de origem.
_Evitar_: Freela como entidade diferente de projeto.

**Tarefa**:
Atividade do quadro global, com associação opcional a um projeto.
_Evitar_: Task nos documentos em português.

**Exclusão de Tarefa**:
Remoção permanente de uma Tarefa ativa. Os Registros de horas podem ser preservados sem a associação à Tarefa ou, quando ainda não vinculados a uma fatura válida, excluídos mediante escolha e confirmação explícitas. Tarefas arquivadas são consideradas concluídas e não podem ser excluídas.

**Cronômetro global**:
Contagem única do trabalho em andamento, associada opcionalmente a uma tarefa e a um projeto.

**Registro de horas**:
Período de trabalho com descrição própria, criado pelo cronômetro ou manualmente. Pode reunir Anotações.
_Evitar_: Atividade como sinônimo de registro de horas.

**Anotação**:
Texto curto, com até 500 caracteres e possivelmente vazio, que registra o que foi feito dentro de um Registro de horas. Cada Anotação tem horário de criação automático, pode ser editada ou excluída enquanto o Registro não estiver faturado e é mostrada na ordem em que foi criada. Pode existir em qualquer Registro de horas, inclusive encerrado, lançado manualmente ou sem Tarefa e sem Projeto. Não é exibida no timesheet nem na fatura. Arquivar ou excluir uma Tarefa não remove suas Anotações: elas acompanham o Registro.
_Evitar_: Atividade para se referir a Anotação, porque Atividade já designa Tarefa.

**Timesheet**:
Relatório dos registros de horas selecionados para exportação.

**Fatura**:
Documento numerado de cobrança do trabalho, chamado Invoice na versão em inglês.
_Evitar_: Recibo como sinônimo de fatura.

**Dados de pagamento**:
Conjunto de informações para recebimento que pode ser escolhido para uma fatura.

**Prévia de fatura**:
Visualização dos dados e valores de uma possível fatura antes da emissão, sem número consumido nem registros de horas bloqueados.

**Emissão de fatura**:
Confirmação que salva a fatura com seus dados e valores, atribui seu número e bloqueia os registros de horas incluídos.

**Cancelamento de fatura**:
Invalidação de uma fatura que preserva o documento e seu número e libera os registros de horas associados.

**Marcação de pagamento**:
Registro manual de que uma fatura foi paga integralmente, acompanhado da data do pagamento.

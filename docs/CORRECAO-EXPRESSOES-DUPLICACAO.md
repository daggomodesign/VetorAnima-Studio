# Correção da duplicação com expressões

A duplicação preserva a animação da raiz, as trilhas dos descendentes e o objeto original. Em X/Y com expressão, o deslocamento da cópia é aplicado ao resultado da expressão, não à entrada `v`. A duplicação repetida acumula o deslocamento. Ao limpar a expressão na interface, o deslocamento é incorporado à base e às chaves.

A suíte automatizada cobre keyframes, grupos, ossos/IK, ciclos, expressões válidas, inválidas e dependentes do tempo, deslocamentos negativos e sucessivos, e ida e volta de projetos nativos. Resultado nesta entrega: 33/33 testes.

Projetos com `exprOffset` não nulo são salvos no formato nativo 2, que versões anteriores devem recusar para evitar uma posição incorreta silenciosa. Projetos sem esse campo continuam exportados no formato 1. Atualize a aplicação antes de abrir projetos no formato 2. Salvamentos locais não devem ser abertos em uma versão antiga do aplicativo.

Limitações: a distância de duplicação é local ao pai; um pai transformado muda o deslocamento observado no palco. Objetos seguindo uma trajetória externa podem ter sua posição X/Y controlada pela trajetória. Não foi realizado teste em Android físico.

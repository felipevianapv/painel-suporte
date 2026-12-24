# Painel de Suporte

Painel pessoal de apoio ao suporte técnico: links, consultas rápidas, gerador de
textos, plantão e anotações. Roda inteiro no navegador, sem servidor e sem login.

> [!CAUTION]
> ## NÃO SUBA O CONTEÚDO PRIVADO PARA O GITHUB
>
> O código deste projeto é vazio de propósito. O conteúdo da empresa fica no
> arquivo `conteudo-privado.json`, que **nunca** pode ir para o repositório, nem
> para dentro de `src/` ou `public/`. O mesmo vale para os backups
> (`backup-*.json`), porque eles contêm tudo o que você anotou.
>
> O `.gitignore` bloqueia todo `.json` que não seja de configuração do projeto.
> Ele **não** bloqueia print, planilha, texto ou `.zip` com outro nome: confira
> sempre o checklist antes de publicar.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo.

```
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente `http://localhost:5173`).

| Comando           | Para que serve                                         |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Abre o app para uso e testes no seu computador         |
| `npm test`        | Roda os testes automáticos das regras                  |
| `npm run build`   | Confere os tipos e gera a versão final na pasta `dist` |
| `npm run preview` | Mostra a versão final gerada pelo `build`              |
| `npm run lint`    | Procura problemas comuns no código                     |

## Como importar o conteúdo

1. Abra a aba **Backup** e clique em **Escolher arquivo**.
2. Escolha o `conteudo-privado.json`. Ele é lido só no navegador.
3. Confira o resumo: ele mostra, parte por parte, quanto vem no arquivo, quanto
   há aqui e o que muda. Nada é gravado antes de você escolher.
4. Escolha **Mesclar** ou **Substituir tudo**.

Antes de gravar, o painel guarda sozinho uma cópia do que existia: uma no
navegador (**Backup > Conferir a cópia** volta como estava) e outra nos
downloads (`backup-site-antes-de-importar-...json`). Só a última cópia fica no
navegador.

## Onde ficam os dados

Os dados ficam só no navegador e no computador em que você usa o app. Trocar de
navegador, trocar de computador ou limpar os dados do site faz o app abrir vazio.
O jeito de levar os dados de um lugar para outro é o backup: **Backup > Exportar
tudo** baixa um arquivo que a outra máquina importa. O nome diz de onde ele saiu,
o dia e a hora: `backup-site-2026-12-23-2113.json` ou `backup-localhost-...`.

Antes de gerar, o painel mostra quantos itens há em cada parte. Depois, lê o
arquivo de volta e compara: se algo não bater, avisa em vermelho e não baixa.
Com o painel aberto em duas abas, uma se atualiza quando a outra muda os dados.

- **Mesclar** só junta: mantém tudo que já existe e acrescenta o que é novo. Se o
  mesmo item estiver nos dois, fica o daqui, mesmo que o arquivo traga uma versão
  mais nova. O resumo mostra quais são. Para reconhecer "o mesmo item", o painel
  usa o código (telas, funções, PDV), o termo (glossário) ou o id e depois o
  título (cola, casos e o resto).
- **Substituir tudo** apaga o que está no navegador e deixa só o arquivo.
- O endereço também conta: `localhost:5173` e `localhost:5174` são, para o
  navegador, dois sites diferentes, cada um com os seus dados.

## O que tem em cada aba

- **Início:** situação do atendimento, busca em todas as abas, atalhos com
  contagem e as regras da chamada.
- **Links:** endereços por grupo. As setas mudam a ordem dentro do grupo.
- **Cola Sol.NET:** abre com os favoritos (estrela) e os últimos usados. A busca
  procura em tudo e mostra primeiro quem tem a palavra no título ou na tela. Os
  itens ficam em três grupos: Atendimento, Rotinas e Estudar (com todos os
  manuais grandes). **Organizar grupos** corrige o palpite do painel sem mudar os
  itens; o que não encaixou fica em "Sem grupo". Favoritos e grupos vão no
  backup; os recentes, não.
- **Rejeições fiscais:** erros de nota, mensagens do sistema e casos reais.
- **Gerador de chamada:** monta os textos e guarda modelos.
- **Mensagens WhatsApp:** `{nome}` ou `{hora}` no texto viram campos para
  preencher na hora de copiar.
- **Anotações:** salvam sozinhas quando você para de digitar.
- **Plantão e Backup.**

## Fotos e leitura de texto (OCR)

Cola, Rejeições e Anotações aceitam fotos: escolha o arquivo, arraste ou cole com
Ctrl+V. Antes de guardar, recorte ou cubra com a tarja os dados de cliente. O que
fica de fora é apagado da foto de verdade, e ela é reduzida para no máximo
1600 px.

O botão **Ler texto da foto** usa o `tesseract.js` dentro do navegador. O leitor e
o pacote de português fazem parte do app: a foto não é enviada e nada é baixado de
outro site. Os arquivos do leitor (uns 5,4 MB) só são carregados no primeiro
clique. O OCR erra: confira o texto antes de salvar.

## Organização do código

```
src/
  abas.ts        lista das abas (nome e ordem do menu)
  App.tsx        monta a página
  components/    peças usadas em várias telas: menu, topo, botão copiar
  db/            banco de dados do navegador (db.ts é o único que mexe nele)
  features/      uma pasta para cada aba
  lib/           regras e lógica, com os testes ao lado (*.test.ts)
  styles/        tema.css (cores e tempos), layout.css (posições),
                 componentes.css (peças), listas.css (abas de conteúdo e fotos),
                 animacoes.css (movimentos)
vite.config.ts   montagem do app e regra de segurança da página (CSP)
.github/         publicação no GitHub Pages, que só roda quando você manda
```

## Configuração

O arquivo `.env.example` explica a `VITE_BASE`, usada só para publicar no GitHub
Pages. Para rodar no seu computador não precisa mexer nela.

## Segurança

- A página tem uma **Content-Security-Policy** (CSP), que é a lista do que ela pode
  carregar. Só valem arquivos do próprio site, e ela não consegue mandar dados para
  outros endereços. A regra fica no `vite.config.ts` e entra no `index.html` ao
  montar o app. No `npm run dev` ela é um pouco mais aberta, porque o Vite escreve
  scripts dentro da página.
- O painel avisa quando o texto parece dado de cliente, mas não bloqueia. Ele não
  enxerga dados dentro das fotos.
- Os dados ficam **sem senha** no navegador. Quem usa o seu usuário do computador
  consegue abrir o painel e ver tudo. Os backups também não têm senha.

## Publicar no GitHub Pages

Nada aqui publica sozinho. Faça só depois do checklist.

### Repositório público ou privado?

|                          | Público                 | Privado                             |
| ------------------------ | ----------------------- | ----------------------------------- |
| Quem vê o **código**     | Qualquer pessoa         | Só quem você convidar               |
| Quem abre o **site**     | Qualquer pessoa         | Qualquer pessoa que tenha o link    |
| GitHub Pages             | Grátis                  | Precisa de plano pago (GitHub Pro)  |

Quem abrir o site vê o painel **vazio**, porque o seu conteúdo fica só no seu
navegador. Se puder, prefira o repositório privado: um arquivo enviado por engano
em um repositório público pode ser copiado antes de você apagar.

### Checklist antes de publicar

- [ ] **Perguntar aos responsáveis na empresa** se pode publicar a ferramenta.
- [ ] Depois do `git add` e **antes** do primeiro `commit`, ver a lista do que vai
      subir:

      git status
      git ls-files

- [ ] Rodar esta busca. Ela precisa voltar **vazia**:

      git ls-files | Select-String "(conteudo|backup|private)[^/]*\.(json|zip)$"

      No Git Bash ou no Linux:

      git ls-files | grep -iE "(conteudo|backup|private)[^/]*\.(json|zip)$"

- [ ] Conferir na lista se não há print, planilha ou texto com dado de cliente.
- [ ] Procurar nomes de clientes no código. Troque pelas palavras certas:

      git grep -i "nome do cliente"

- [ ] Rodar `npm test` e `npm run build`.
- [ ] Exportar um backup e guardar fora da pasta do projeto.

A busca olha só `.json` e `.zip` porque o código tem arquivos como `backup.ts` e
`mesclarConteudo.ts`, que podem subir.

### Passo a passo

1. Crie o repositório em <https://github.com/new>, sem README.
2. Na pasta do projeto, rode um comando por vez:

   ```
   git init -b main
   git add .
   git status
   ```

3. Faça o checklist acima. Só continue se estiver tudo certo.
4. Envie o código, trocando `USUARIO` e `REPOSITORIO`:

   ```
   git commit -m "Painel de suporte"
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```

5. No GitHub, abra **Settings > Pages** e, em **Source**, escolha **GitHub
   Actions**.
6. Abra **Actions > Publicar no GitHub Pages > Run workflow**. O endereço aparece no
   fim: `https://USUARIO.github.io/REPOSITORIO/`.
7. O site abre vazio. No painel do seu computador, exporte um backup e importe no
   site.

Não use o nome `USUARIO.github.io` para o repositório: o endereço muda e o site abre
em branco.

> [!WARNING]
> Para o navegador, todos os sites em `USUARIO.github.io` são um só. Outra página
> sua publicada nessa conta conseguiria ler os dados do painel. Não publique nela
> código em que você não confia.

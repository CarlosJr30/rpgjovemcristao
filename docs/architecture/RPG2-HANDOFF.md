# RPG Jovem Cristão 2.0 — handoff para outro computador

Estado registrado em 2026-12-01. Repositório `CarlosJr30/rpgjovemcristao`; branch de trabalho `codex/rpg2-004-official-travelers`; base `ef015bca6063767eb5fea2b3bfeaf2b86f2d2403` (RPG2-003-FINAL). A branch contém a documentação pendente da RPG2-003, o contrato TASK-0126 e a referência oficial combinada. O trabalho de modelos 3D permanece BLOCKED até a máquina RTX 3060 ficar disponível. Não integrar modelos ao jogo, nem fazer rigging/animação antes do aceite visual.

## Clonar e abrir

No PowerShell do novo computador:

```powershell
git clone https://github.com/CarlosJr30/rpgjovemcristao.git D:\Projetos\RPG_JOVEM_CRISTAO
git -C D:\Projetos\RPG_JOVEM_CRISTAO fetch --all --tags
git -C D:\Projetos\RPG_JOVEM_CRISTAO switch --create codex/rpg2-004-official-travelers --track origin/codex/rpg2-004-official-travelers
Set-Location D:\Projetos\RPG_JOVEM_CRISTAO
code .
```

Se o `code` não estiver no PATH, abra o VS Code e use **File → Open Folder**. Confirme `git status --short --branch` antes de trabalhar. Não faça checkout forçado nem descarte alterações locais. O clone completo busca todas as branches remotas; o bundle complementar preserva também branches/commits locais dos outros workspaces que ainda não chegaram ao GitHub.

## Pré-requisitos do projeto web

- Git para Windows.
- Node.js `24.16.0` e npm `11.13.0`, definidos por `.node-version`, `package.json` e CI.
- O lockfile é `package-lock.json`; instalar dependências com `npm ci` a partir da raiz do monorepo. `npm install` pode alterar o lockfile e não é o fluxo reproduzível.
- VS Code é opcional para abrir o repositório; use a distribuição oficial gratuita.
- Blender estável para acabamento e inspeção, instalado do site oficial. O script de preparação apenas detecta os programas e cria um venv local; não baixa nem instala software.

Após revisar o script, execute da raiz:

```powershell
.\scripts\rpg2-004\Initialize-Rpg2Computer.ps1
```

Para solicitar que o script rode `npm ci` (somente quando `node_modules` não existir):

```powershell
.\scripts\rpg2-004\Initialize-Rpg2Computer.ps1 -InstallNodeDependencies
```

## Ambiente isolado de geração 3D

RTX 3060 12 GB atende ao requisito publicado pelo Stable Fast 3D de aproximadamente 6 GB VRAM para uma imagem. A instalação Windows do SF3D é declarada experimental e o README requer Visual Studio 2022, PyTorch instalado com build CUDA compatível, `setuptools==69.5.1`, `wheel` e requirements do próprio repositório. Python é isolado em `dev-assets/rpg2-004/.venv`; não instalar dependências do gerador no ambiente Node do monorepo. Verifique `nvidia-smi` e `torch.cuda.is_available()` antes de inferência.

Fluxo inicial, somente na máquina de destino e após conferir as versões atuais e a licença:

1. Instale Git, Node.js, VS Code, Blender, Python 3.10 e Visual Studio 2022 com Desktop development with C++ a partir dos distribuidores oficiais.
2. Rode o script de pré-requisitos; ele cria `.venv` sem instalar PyTorch/modelos.
3. Ative `dev-assets/rpg2-004/.venv/Scripts/Activate.ps1`.
4. Use o seletor oficial do PyTorch para Windows/Pip/CUDA compatível com o driver NVIDIA; instale apenas o comando indicado ali dentro do venv. O pacote CUDA do PyTorch inclui as bibliotecas de runtime necessárias; mantenha driver NVIDIA atualizado.
5. Clone o repositório oficial SF3D fora do monorepo, solicite acesso ao modelo gated no Hugging Face e autentique localmente com token de leitura. Não salve token em arquivo versionado, `.env`, log, memória ou prompt. Nunca transfira o token entre máquinas.
6. Siga os passos de instalação do README SF3D para Windows. Fixe e registre o commit efetivamente usado e guarde licença/atribuição. Primeiro rode `python run.py --help` e uma imagem de exemplo não oficial; depois trabalhe com os recortes dos viajantes oficiais.
7. Use a saída como ponto inicial de malha, compare as quatro vistas aprovadas e faça correção manual no Blender. SF3D reconstrói a partir de imagem única; não promete reconstrução multivista coerente automaticamente. Só os modelos revisados manualmente podem ser apresentados como candidatos oficiais.

Stable Fast 3D usa a Stability AI Community License, não MIT: há termos para redistribuição e uso comercial (registro exigido para uso comercial; licença comunitária gratuita abaixo do limite de receita indicado no contrato). Leia o texto vigente e confirme que o uso planejado está coberto antes de gerar ou distribuir. O acesso ao peso é gated. Se os termos ou acesso não servirem, não baixe pesos; avalie TripoSR ou outro modelo com licença e requisitos compatíveis e registre a decisão antes de usar.

Referências oficiais:

- [Stable Fast 3D — código, instalação, Windows experimental, requisito de VRAM e inferência GLB](https://github.com/Stability-AI/stable-fast-3d)
- [Licença Stability AI Community](https://github.com/Stability-AI/stable-fast-3d/blob/main/LICENSE.md)
- [PyTorch — instalador oficial e seleção CUDA](https://pytorch.org/get-started/locally/)
- [Blender — download oficial](https://www.blender.org/download/)
- [Blender — requisitos de sistema](https://www.blender.org/download/requirements/)

## Arquivos de arte e destino

A referência aprovada combinada está em `dev-assets/rpg2-004/references/Prancha dos persoganes oficiais.png` (nome preservado da origem). SHA-256: `1B057C23EB0437BFD4F0B14D263FC1E243EE8A61F1D54B64FDDE711E6A1C353E`. Ela contém as vistas frontais, perfil, costas e 3/4 dos dois viajantes. Não editar ou substituir a prancha.

Para continuidade RPG2-002, também estão preservados em `dev-assets/rpg2-004/references/rpg2-002-home/` o pacote ASSET-007 aprovado e a captura da tela inicial. Os hashes constam no `README.md` do diretório. A atualização de TASK-0123 e o registro concluído TASK-0124 acompanham a documentação RPG2-002.

Guardar fontes, renders, `.blend`, `.glb` e evidências em `dev-assets/rpg2-004/`. Manter o ambiente Python fora do Git (o diretório `.venv` é ignorado). Nunca incluir credenciais, tokens HF, `.env*` privados, bibliotecas de modelos, caches ou dados de conta no commit.

## Variáveis de ambiente

Os valores são específicos de cada ambiente e não fazem parte deste handoff. Consulte os exemplos vazios versionados antes de configurar valores localmente. Configurações privadas locais foram copiadas para uma pasta separada, fora deste repositório e do pacote público; transfira-as manualmente por meio privado e valide o ambiente antes de usar.

- `NEXT_PUBLIC_SUPABASE_URL` — URL do Supabase do ambiente escolhido.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — chave publicável correspondente.
- `NEXT_PUBLIC_AUTH_EMAIL_FLOW` — fluxo de autenticação; atual padrão `link`.
- `NEXT_PUBLIC_CREATION_CHECKPOINTS` — flag usada no Preview TEST da exploração.
- `DATABASE_URL` — reservado no exemplo da raiz para trabalho futuro do servidor; não é necessário para abrir a Home.

Nunca copie variáveis Production para desenvolvimento. Não versione `apps/web/.env.local` ou `.env`. Para a modelagem local, não são necessárias variáveis Supabase, Vercel ou do jogo. Token Hugging Face, se necessário para baixar o peso gated, fica apenas no mecanismo local de credenciais.

## Continuidade e aceite

Leia primeiro `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md` e `tasks/active/TASK-0126-rpg2-004b-c-travelers.md`. A diretriz permanente é TESTES MÍNIMOS ESSENCIAIS; para os modelos, faça somente as validações listadas em TASK-0126.

Estado da tarefa: **BLOCKED** no computador de origem; não há ainda nenhum GLB, BLEND ou render. Próxima atividade: executar preflight no PC RTX 3060, confirmar drivers, RAM/disco, toolchain e licença/acesso SF3D; então retomar a produção dos dois modelos conforme TASK-0126. Zero custo adicional, sem Vercel/Supabase, sem gameplay. Esperar homologação visual antes de rigging ou animação.

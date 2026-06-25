const SUPABASE_URL = "https://vaeuguebnpgaxbtywfmj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_eRz5ZMiOw-RdniNA7_55Kg_M6pMd-ha";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); 

const gridItens = document.querySelector('#grid-itens');
const gridAgenda = document.querySelector('#grid-agenda');
const inputPesquisa = document.querySelector('#input-pesquisa');

let postagensLocais = [];

// ==========================================================================
// CARREGAR CATÁLOGO (BLOG & AVISOS)
// ==========================================================================
// ==========================================================================
// CARREGAR CATÁLOGO (BLOG & AVISOS)
// ==========================================================================
async function carregarCatalogo() {
    const { data: postagens, error } = await supabaseClient
        .from('postagens') 
        .select('*')
        // 1º Critério: Prioriza os que estão fixados (true vem antes de false usando ascending: false)
        .order('fixado', { ascending: false }) 
        // 2º Critério: Desempata os posts pela ordem alfabética do título
        .order('titulo', { ascending: true }); 

    if (error) {
        console.error("Erro ao buscar dados do banco:", error);
        gridItens.innerHTML = "<p>Erro ao carregar as postagens. Tente novamente mais tarde.</p>";
        return;
    }

    postagensLocais = postagens; 
    renderizarItens(postagensLocais); 
}
// ==========================================================================
// FUNÇÃO PARA CARREGAR A COR DO SPAN (YESHUA)
// ==========================================================================
async function carregarCorDinamica() {
    // Busca o registro mais recente da tabela 'span_yeshua'
    const { data: configuracaoCor, error } = await supabaseClient
        .from('span_yeshua')
        .select('color_code')
        .order('id', { ascending: false }) // se usar ID sequencial
        .limit(1)
        .single();

    if (error) {
        console.error("Erro ao buscar a cor dinâmica:", error);
        return; // Se der erro, mantém a cor padrão do CSS
    }

    // Se encontrar uma cor válida no banco, aplica ao span
    if (configuracaoCor && configuracaoCor.color_code) {
        const spanYeshua = document.querySelector('.imgLogo h1 span');
        if (spanYeshua) {
            spanYeshua.style.color = configuracaoCor.color_code;
        }
    }
}

// Chame a função no final do seu script junto com as outras inicializações:
carregarCatalogo();
carregarAgenda();
carregarCorDinamica(); // <-- Adicione esta linha
function renderizarItens(listaDePostagens) {
    gridItens.innerHTML = "";

    if (listaDePostagens.length === 0) {
        gridItens.innerHTML = `<div class="sem-resultados">Nenhuma postagem encontrada...</div>`;
        return;
    }

    listaDePostagens.forEach(post => {
        let elementoMidia = "";
        const url = post.imagem_url || "";
        const urlSemQuery = url.split('?')[0];

        if (url.includes("youtube.com") || url.includes("youtu.be")) {
            let videoId = "";
            if (url.includes("youtube.com/watch?v=")) {
                videoId = url.split("v=")[1].split("&")[0];
            } else if (url.includes("youtu.be/")) {
                videoId = url.split("youtu.be/")[1].split("?")[0];
            }
            elementoMidia = `<iframe src="https://www.youtube.com/embed/${videoId}" class="foto-produto" frameborder="0" allowfullscreen style="border:none;"></iframe>`;
        
        } else if (urlSemQuery.match(/\.(mp4|webm|ogg|mov|m4v|3gp|quicktime)$/i)) {
            elementoMidia = `
                <video class="foto-produto" controls playsinline preload="metadata">
                    <source src="${url}" type="video/mp4">
                    Seu navegador não suporta a reprodução de vídeos.
                </video>
            `;
            
        } else {
            elementoMidia = `<img src="${url}" class="foto-produto" alt="${post.titulo || 'Imagem'}" onerror="this.src='https://images.unsplash.com/photo-1504052434569-70ad5836ab65?w=500'">`;
        }

        // Lógica do selo Fixado (mantendo a alteração anterior)
        const tagFixado = post.fixado 
            ? `<div class="tag-fixado"><i class="fa-solid fa-thumbtack"></i> FIXADO</div>` 
            : '';

        // --- NOVA LÓGICA: Calcula o tempo relativo ---
        const tempoDecorrito = formatarTempoDecorrido(post.criado_em);

        gridItens.innerHTML += `
            <div class="card-item">
                <div class="container-foto">
                    ${tagFixado}
                    ${elementoMidia}
                </div>
                <div class="info-produto">
                    <h3 class="nome-produto">${post.titulo}</h3>
                    
                    ${tempoDecorrito ? `<span class="tempo-postagem"><i class="fa-regular fa-clock"></i> ${tempoDecorrito}</span>` : ''}
                    
                    <p style="color: #64748b; font-size: 15px; margin-top: 8px;">${post.descricao || ''}</p>
                    ${post.link_url ? `<a href="${post.link_url}" target="_blank" style="color: #2563eb; text-decoration: none; font-size: 16px; margin-top: 10px; font-weight: 600;">Saiba Mais <i class="fa-solid fa-arrow-right"></i></a>` : ''}
                </div>
            </div>
        `;
    });
}
// ==========================================================================
// CARREGAR AGENDA SEMANAL
// ==========================================================================
async function carregarAgenda() {
    if (!gridAgenda) return;

    // Busca os dados da nova tabela ordenada pelos itens mais recentes
    const { data: agenda, error } = await supabaseClient
        .from('agenda_semanal')
        .select('*')
        .order('criado_em', { ascending: false });

    if (error) {
        console.error("Erro ao buscar dados da agenda:", error);
        gridAgenda.innerHTML = "<p>Erro ao carregar a agenda semanal.</p>";
        return;
    }

    renderizarAgenda(agenda);
}

function renderizarAgenda(listaAgenda) {
    gridAgenda.innerHTML = "";

    if (listaAgenda.length === 0) {
        gridAgenda.innerHTML = `<div class="sem-resultados">Nenhum evento na agenda para esta semana...</div>`;
        return;
    }

    listaAgenda.forEach(item => {
        // Renderiza a imagem somente se ela tiver sido preenchida
        let elementoImagem = "";
        if (item.imagem_url && item.imagem_url.trim() !== "") {
            elementoImagem = `
                <div class="agenda-container-foto">
                    <img src="${item.imagem_url}" class="agenda-foto" alt="Imagem da Agenda">
                </div>
            `;
        }

        // Renderiza o link somente se ele tiver sido preenchida
        let elementoLink = "";
        if (item.link_url && item.link_url.trim() !== "") {
            elementoLink = `<a href="${item.link_url}" target="_blank" class="agenda-btn-link">Saiba Mais <i class="fa-solid fa-arrow-right"></i></a>`;
        }

        // Renderiza a descrição somente se ela tiver sido preenchida
        let elementoDescricao = "";
        if (item.descricao && item.descricao.trim() !== "") {
            elementoDescricao = `<p class="agenda-texto">${item.descricao}</p>`;
        }

        // Monta o card flexível e dinâmico da agenda
        gridAgenda.innerHTML += `
            <div class="agenda-card">
                ${elementoImagem}
                <div class="agenda-info">
                    ${elementoDescricao}
                    ${elementoLink}
                </div>
            </div>
        `;
    });
}
// Função para calcular o tempo decorrido de forma amigável
function formatarTempoDecorrido(dataString) {
    if (!dataString) return "";

    const agora = new Date();
    const dataPost = new Date(dataString);
    const diferencaEmSegundos = Math.floor((agora - dataPost) / 1000);

    if (diferencaEmSegundos < 60) {
        return "agora mesmo";
    }

    const diferencaEmMinutos = Math.floor(diferencaEmSegundos / 60);
    if (diferencaEmMinutos < 60) {
        return `há ${diferencaEmMinutos} min`;
    }

    const diferencaEmHoras = Math.floor(diferencaEmMinutos / 60);
    if (diferencaEmHoras < 24) {
        return `há ${diferencaEmHoras} ${diferencaEmHoras === 1 ? 'hora' : 'horas'}`;
    }

    const diferencaEmDias = Math.floor(diferencaEmHoras / 24);
    if (diferencaEmDias < 7) {
        return `há ${diferencaEmDias} ${diferencaEmDias === 1 ? 'dia' : 'dias'}`;
    }

    // Se tiver mais de uma semana, exibe a data formatada DD/MM/AAAA
    return dataPost.toLocaleDateString('pt-BR');
}

// Escutas de evento e inicializações
inputPesquisa.addEventListener('input', (evento) => {
    const termoBuscado = evento.target.value.toLowerCase().trim();
    const resultadoFiltrado = postagensLocais.filter(post => 
        post.titulo.toLowerCase().includes(termoBuscado)
    );
    renderizarItens(resultadoFiltrado);
});

// Inicializa ambas as consultas ao carregar o site
carregarCatalogo();
carregarAgenda();

// ==========================================================================
// CONTROLES DE INTERFACE (MENU MOBILE & PESQUISA)
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const botaoMenu = document.querySelector('.botao-menu');
    const botaoFecharMenu = document.querySelector('#btn-fechar-menu');
    const modalMenu = document.querySelector('#modal-menu');

    if (botaoMenu && modalMenu) {
        botaoMenu.addEventListener('click', () => {
            modalMenu.classList.add('active');
            document.body.style.overflow = 'hidden'; 
        });
    }

    if (botaoFecharMenu && modalMenu) {
        botaoFecharMenu.addEventListener('click', () => {
            modalMenu.classList.remove('active');
            document.body.style.overflow = ''; 
        });
    }

    if (modalMenu) {
        modalMenu.addEventListener('click', (e) => {
            if (e.target === modalMenu) {
                modalMenu.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const btnRevelarPesquisa = document.querySelector('#btn-revelar-pesquisa');
    const pesquisaExpansivel = document.querySelector('#pesquisa-expansivel');
    const inputPesquisaReal = document.querySelector('#input-pesquisa');

    if (btnRevelarPesquisa && pesquisaExpansivel) {
        btnRevelarPesquisa.addEventListener('click', (e) => {
            e.stopPropagation();
            pesquisaExpansivel.classList.toggle('ativo');
            
            if (pesquisaExpansivel.classList.contains('ativo')) {
                inputPesquisaReal.focus();
            }
        });
    }

    document.addEventListener('click', (e) => {
        if (pesquisaExpansivel && !pesquisaExpansivel.contains(e.target) && e.target !== btnRevelarPesquisa) {
            pesquisaExpansivel.classList.remove('ativo');
        }
    });
});
// ==========================================================================
// REDIRECIONAMENTO DE LOGIN (DESKTOP & MOBILE)
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Seleciona todos os botões que possuem a classe 'btnLogin'
    const botoesLogin = document.querySelectorAll('.btnLogin');
    
    botoesLogin.forEach(botao => {
        botao.addEventListener('click', () => {
            window.location.href = 'login.html';
        });
    });
});
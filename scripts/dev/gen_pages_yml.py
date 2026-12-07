#!/usr/bin/env python3
"""Gera o .pages.yml (painel Pages CMS). Rode: python3 scripts/dev/gen_pages_yml.py"""
import yaml, os

class Flow(dict): pass
class FList(list): pass
class D(yaml.SafeDumper):
    def ignore_aliases(self, data): return True
D.add_representer(FList, lambda d, data: d.represent_sequence('tag:yaml.org,2002:seq', data, flow_style=True))
D.add_representer(Flow, lambda d, data: d.represent_mapping('tag:yaml.org,2002:map', data, flow_style=True))

ICONS = [('i-chat','Conversa / WhatsApp'),('i-cart','Carrinho de compras'),('i-tool','Ferramenta / reparo'),('i-phone2','Celular'),('i-phone','Telefone'),
 ('i-screen','Tela'),('i-battery','Bateria'),('i-plug','Conector de carga'),('i-chip','Chip / placa'),('i-micro','Microscópio / microssolda'),('i-search','Lupa / diagnóstico'),
 ('i-drop','Gota / celular molhado'),('i-lens','Câmera / lente'),('i-back','Tampa traseira'),('i-sound','Som / áudio'),('i-btns','Botões e sensores'),
 ('i-code','Código / software'),('i-cloud','Nuvem / backup'),('i-case','Capinha'),('i-film','Película'),('i-charger','Carregador'),('i-cable','Cabo'),
 ('i-earbuds','Fones de ouvido'),('i-headmic','Headset com microfone'),('i-headset','Headset'),('i-speaker','Caixa de som'),('i-watch','Smartwatch'),
 ('i-tablet','Tablet'),('i-game','Game'),('i-box','Caixa / produto novo'),('i-renew','Renovado / recondicionado'),('i-wifi','Sem fio'),('i-wire','Com fio'),
 ('i-massage','Bem-estar'),('i-bottle','Garrafa'),('i-perfume','Perfume'),('i-shield','Escudo / garantia'),('i-lock','Cadeado'),('i-check','Check / ok'),
 ('i-clock','Relógio'),('i-bolt','Raio'),('i-pin','Localização'),('i-store','Loja'),('i-cam','Câmera / Instagram'),('i-fb','Facebook'),('i-plus','Mais'),
 ('i-medal','Medalha'),('i-trophy','Troféu'),('i-star','Estrela'),('i-heart','Coração'),('i-rocket','Foguete'),('i-target','Alvo'),('i-users','Pessoas'),
 ('i-doc','Documento'),('i-swap','Troca'),('i-cash','Dinheiro'),('i-arrow','Seta'),('i-play','Play'),('i-pause','Pausa'),('i-g','Google'),
 ('i-gmaps','Google Maps'),('i-waze','Waze')]
ACOES = [('whatsapp_geral','WhatsApp: atendimento geral'),('whatsapp_celular','WhatsApp: comprar celular'),('whatsapp_reparo','WhatsApp: orçamento de reparo'),
 ('whatsapp_acessorio','WhatsApp: acessórios'),('whatsapp_capinha','WhatsApp: capinhas'),('instagram','Instagram'),('google_maps','Google Maps'),
 ('waze','Waze'),('telefone','Ligar para o telefone'),('outro','Outro link (preencha o campo "Link")')]
ESTILOS = [('padrao','Dourado cheio'),('contorno','Contorno'),('branco','Branco'),('escuro','Escuro'),('waze','Azul do Waze')]
FUNDOS = [('padrao','Escuro (padrão)'),('azul','Escuro com degradê'),('dourado','Dourado')]
FOCOS = []
for y,l in [(0,'Topo'),(10,'Quase topo'),(20,'Parte de cima'),(25,'Parte de cima (25%)'),(30,'Um pouco acima (30%)'),(35,'Um pouco acima (35%)'),(40,'Pouco acima (40%)'),(45,'Pouco acima (45%)'),(50,'Centro'),(55,'Pouco abaixo (55%)'),(60,'Abaixo (60%)'),(70,'Parte de baixo (70%)'),(75,'Parte de baixo (75%)'),(90,'Quase base'),(100,'Base')]:
    FOCOS.append((f'50% {y}%', l))
FOCOS += [('0% 50%','Esquerda'),('25% 50%','Centro-esquerda'),('75% 50%','Centro-direita'),('100% 50%','Direita')]

def vals(pairs): return {'values':FList(Flow(value=v,label=l) for v,l in pairs)}
def f(name,label,type='string',desc=None,**kw):
    d={'name':name,'label':label,'type':type}
    if desc: d['description']=desc
    d.update(kw); return d
def S(n,l,desc=None,**k): return f(n,l,'string',desc,**k)
def T(n,l,desc=None,**k): return f(n,l,'text',desc,**k)
def BOOL(n,l,desc=None,default=True): return f(n,l,'boolean',desc,default=default)
def SEL(n,l,pairs,desc=None,default=None,**k):
    d=f(n,l,'select',desc,options=vals(pairs),**k)
    if default is not None: d['default']=default
    return d
def IMG(n,l,media='fotos',desc=None,**k): return f(n,l,'image',desc,options={'media':media},**k)
def ICO(n='icone',l='Ícone'): return SEL(n,l,ICONS)
def FOCO(n='foco',l='Parte da foto que aparece (foco)'): return SEL(n,l,FOCOS,'Como a foto é enquadrada no formato 4:5. Use "Topo" para mostrar mais a parte de cima.',default='50% 50%')
def OBJ(n,l,fields,desc=None,**k): return f(n,l,'object',desc,fields=fields,**k)
def LST(n,l,fields,desc=None,**k):
    d=f(n,l,'object',desc,fields=fields,list=True); d.update(k); return d
def SLST(n,l,desc=None): return f(n,l,'string',desc,list=True)

def botao_fields():
    return [S('texto','Texto do botão'),ICO(),SEL('acao','O que o botão faz',ACOES,default='whatsapp_geral'),
            S('url','Link (só se escolher "Outro link")','Ex.: https://... ou #contato'),SEL('estilo','Estilo',ESTILOS,default='padrao')]
def BOTAO(n='botao',l='Botão'): return OBJ(n,l,botao_fields())
def BOTOES(n='botoes',l='Botões'): return LST(n,l,botao_fields(),'Arraste para mudar a ordem. Use o lixo para excluir.')
def CAB(n='cabecalho',l='Título da seção'):
    return OBJ(n,l,[S('eyebrow','Chamada pequena (acima do título)'),S('titulo','Título'),S('destaque','Parte do título em dourado'),
        S('titulo_fim','Final do título (depois do dourado)'),T('texto','Texto de apoio','Use **negrito** e [texto do link](whatsapp:celular).')])
COMUM = lambda: [S('id','Âncora da seção (para o menu)','Sem espaços nem acentos. Ex.: celulares. O menu aponta para #celulares.'),SEL('fundo','Fundo da seção',FUNDOS,default='padrao')]
def FOTOS(n,l,legenda=False):
    fs=[IMG('imagem','Foto'),S('alt','Descrição da foto (acessibilidade e Google)'),FOCO()]
    if legenda: fs.append(S('legenda','Legenda'))
    return LST(n,l,fs,'Adicione, mova ou exclua fotos. Qualquer proporção: o site enquadra tudo em 4:5 automaticamente.')

blocks = [
 {'name':'hero','label':'Início (topo da página)','fields':[S('id','Âncora'),S('eyebrow_prefixo','Chamada pequena: início (some no celular)'),S('eyebrow','Chamada pequena'),
   S('titulo','Título'),S('titulo_linha2','Título: segunda linha (dourada)'),T('subtitulo','Subtítulo','Use **negrito**.'),BOTOES(),
   LST('selos','Selos (3 diferenciais)',[ICO(),S('negrito','Palavra em negrito'),S('texto','Resto do texto')]),
   BOOL('mostrar_painel','Mostrar o painel de diagnóstico (lado direito)'),
   OBJ('painel','Painel de diagnóstico',[S('titulo','Título do painel'),S('etiqueta','Etiqueta (canto)'),
     LST('linhas','Linhas de teste',[S('rotulo','Item'),S('status','Resultado')]),S('status_rotulo','Rótulo do status'),S('status_valor','Valor do status')])]},
 {'name':'faixa','label':'Faixa rolante de palavras','fields':[SLST('itens','Palavras da faixa')]},
 {'name':'cartoes','label':'Cartões de atendimento rápido','fields':COMUM()+[CAB(),
   LST('cartoes','Cartões',[ICO(),S('titulo','Título'),S('texto','Texto'),S('rotulo','Texto do link (ex.: Chamar no WhatsApp)'),
     SEL('acao','Para onde vai',ACOES,default='whatsapp_geral'),S('url','Link (só se escolher "Outro link")')])]},
 {'name':'video','label':'Destaque com vídeo','fields':COMUM()+[
   f('video','Vídeo (mp4)','file',options={'media':'videos','extensions':['mp4','webm']}),IMG('capa','Imagem de capa do vídeo',media='videos'),
   S('descricao_video','Descrição do vídeo (acessibilidade)'),S('etiqueta_ao_vivo','Etiqueta do vídeo (ex.: Ao vivo da loja)'),S('etiqueta_tema','Etiqueta do tema (ex.: Capinhas)'),
   S('texto_ativar_som','Texto do botão "ativar som"'),S('texto_desativar_som','Texto do botão "desativar som"'),
   S('eyebrow','Chamada pequena'),S('titulo','Título'),S('destaque','Parte do título em dourado'),T('texto','Texto','Use **negrito**.'),BOTOES()]},
 {'name':'assistencia','label':'Assistência técnica (foto + lista de serviços)','fields':COMUM()+[IMG('imagem','Foto'),S('alt','Descrição da foto'),FOCO(),CAB(),
   LST('servicos','Serviços',[ICO(),S('titulo','Serviço')]),BOTAO(),S('nota','Frase embaixo do botão')]},
 {'name':'foto_texto','label':'Foto + texto (com vitrine opcional)','fields':COMUM()+[IMG('imagem','Foto principal'),S('alt','Descrição da foto'),FOCO(),
   ICO('selo_icone','Ícone do selo sobre a foto'),S('selo_texto','Selo sobre a foto (deixe vazio para não mostrar)'),
   S('eyebrow','Chamada pequena'),S('titulo','Título'),S('destaque','Parte do título em dourado'),T('texto','Texto','Use **negrito**.'),
   SLST('checks','Lista de itens com ✓','Use **negrito** em palavras-chave.'),BOTAO(),
   S('vitrine_titulo','Título da vitrine (deixe vazio para não ter)'),S('vitrine_destaque','Vitrine: parte em dourado'),FOTOS('vitrine','Fotos da vitrine'),
   BOTAO('botao_vitrine','Botão abaixo da vitrine'),S('nota_vitrine','Frase abaixo do botão da vitrine')]},
 {'name':'galeria','label':'Galeria de fotos (vitrine, clientes ou carrossel)','fields':COMUM()+[
   SEL('estilo','Aparência',[('vitrine','Vitrine em grade'),('clientes','Grade de clientes (com legenda)'),('carrossel','Carrossel que desliza')],default='vitrine'),
   SEL('colunas','Colunas (só na vitrine)',[('3','3 colunas'),('4','4 colunas')],default='3'),CAB(),FOTOS('fotos','Fotos',legenda=True),
   LST('categorias','Categorias com ícone (opcional)',[ICO(),S('titulo','Nome'),S('subtitulo','Subtítulo')]),BOTAO(),S('nota','Frase embaixo do botão')]},
 {'name':'ceos','label':'Quem está à frente (CEOs)','fields':COMUM()+[IMG('imagem','Foto principal'),S('alt','Descrição da foto principal'),FOCO(),
   IMG('imagem2','Foto pequena'),S('alt2','Descrição da foto pequena'),FOCO('foco2','Foco da foto pequena'),
   ICO('chip_icone','Ícone do selinho'),S('chip_texto','Selinho (ex.: Paixão por inovação)'),S('placa_nome','Nome na placa'),S('placa_texto','Texto da placa'),
   S('eyebrow','Chamada pequena'),S('titulo','Título'),S('destaque','Parte do título em dourado'),ICO('cargo_icone','Ícone do cargo'),S('cargo','Cargo'),
   T('texto','Texto','Use **negrito**.'),LST('destaques','Caixinhas de destaque',[ICO(),S('texto','Texto')]),BOTAO()]},
 {'name':'passos','label':'Passo a passo','fields':COMUM()+[CAB(),LST('passos','Passos (numerados automaticamente)',[ICO(),S('titulo','Título'),S('texto','Texto')])]},
 {'name':'duvidas','label':'Perguntas frequentes','fields':COMUM()+[CAB(),
   LST('itens','Perguntas',[S('pergunta','Pergunta'),T('resposta','Resposta','Use **negrito** e [texto](whatsapp:celular). Opções de link: whatsapp:geral, whatsapp:celular, whatsapp:reparo, whatsapp:acessorio, whatsapp:capinha, instagram:, maps:, waze:')])]},
 {'name':'contato','label':'Endereço, horário e mapa','fields':COMUM()+[CAB(),IMG('imagem','Foto da fachada'),S('alt','Descrição da foto'),FOCO(),
   ICO('selo_icone','Ícone do selo'),S('selo_texto','Selo sobre a foto'),
   LST('horarios','Horários',[S('rotulo','Dia(s) (ex.: Segunda a sexta)'),S('horario','Texto do horário (ex.: 07:30 às 17:30 ou Fechado)'),
     S('dias','Dias da semana em números','0=domingo, 1=segunda ... 6=sábado. Ex.: 1,2,3,4,5'),S('abre','Abre às (HH:MM, vazio = fechado)'),S('fecha','Fecha às (HH:MM)')],
     'O selo "Aberto agora" usa estes horários.'),
   LST('contatos','Contatos',[ICO(),S('rotulo','Rótulo'),S('texto','Texto exibido'),SEL('acao','Para onde vai',ACOES,default='whatsapp_geral'),S('url','Link (só se "Outro link")')]),
   LST('botoes_rota','Botões de rota (Maps, Waze)',botao_fields()),
   BOOL('mostrar_mapa','Mostrar o mapa'),S('mapa_titulo','Cartão do mapa: título'),S('mapa_subtitulo','Cartão do mapa: subtítulo'),
   LST('mapa_links','Links sobre o mapa',botao_fields())]},
 {'name':'chamada_final','label':'Chamada final (CTA)','fields':COMUM()+[IMG('logo','Logo',media='imagens'),S('logo_alt','Descrição do logo'),S('titulo','Título'),
   S('destaque','Parte do título em dourado'),T('texto','Texto'),BOTOES()]},
 {'name':'texto','label':'Bloco de texto (novo)','fields':COMUM()+[S('eyebrow','Chamada pequena'),S('titulo','Título'),S('destaque','Parte do título em dourado'),T('texto','Texto','Use **negrito**.'),BOTOES()]},
 {'name':'divisor','label':'Linha de circuito (divisor)','fields':[S('nota_interna','Anotação (não aparece no site)')]},
]

pagina_fields = [
 OBJ('topo','Topo do site',[BOTAO('botao','Botão do topo e do menu do celular')]),
 LST('menu','Menu',[S('texto','Nome no menu do celular'),S('link','Link da seção','Ex.: #celulares (use a âncora da seção)'),
    S('texto_barra','Nome na barra do topo (deixe vazio para só aparecer no menu do celular)')],'Arraste para reordenar.'),
 f('secoes','Seções da página (arraste para mudar a ordem)','block',list=True,blockKey='tipo',blocks=blocks,
   description='Cada item é uma seção do site, na ordem em que aparece. Use "Adicionar" para criar uma seção nova, arraste para mover e exclua o que não quiser.'),
 OBJ('rodape','Rodapé',[T('descricao','Descrição'),SLST('atendimento','Linhas de atendimento'),BOOL('mostrar_telefone','Mostrar telefone no rodapé'),
    LST('redes','Redes sociais',[ICO(),S('texto','Texto'),SEL('acao','Para onde vai',ACOES,default='instagram'),S('url','Link (só se "Outro link")')]),
    S('copyright','Direitos autorais','Use {ano} para o ano atual.'),S('lema','Frase do canto direito')]),
]
config_fields = [
 OBJ('marca','Marca e logos',[S('nome','Nome da empresa'),S('slogan','Slogan'),IMG('logo_horizontal','Logo horizontal',media='imagens'),
    IMG('logo_vertical','Logo vertical',media='imagens'),IMG('simbolo','Símbolo (pino do mapa, painel e abertura)',media='imagens'),
    LST('fundadoras','Fundadoras (para o Google)',[S('nome','Nome'),S('cargo','Cargo')])]),
 OBJ('contato','Contato',[S('whatsapp','WhatsApp com país e DDD (só números)','Ex.: 5597984234208'),S('telefone_exibido','Telefone como aparece'),
    S('instagram_usuario','Usuário do Instagram (sem @)'),S('instagram_url','Link do Instagram')]),
 OBJ('mensagens','Mensagens prontas do WhatsApp',[T('geral','Atendimento geral'),T('celular','Comprar celular'),T('reparo','Orçamento de reparo'),
    T('acessorio','Acessórios'),T('capinha','Capinhas')],'Texto que já vem escrito quando o cliente clica nos botões.'),
 OBJ('endereco','Endereço e mapa',[S('linha1','Rua e número'),S('linha2','Bairro / cidade'),S('busca_mapa','Texto de busca no Google Maps','Quanto mais completo (rua, bairro, cidade, estado), mais exato o pino.'),
    S('busca_waze','Texto de busca no Waze'),f('fuso','Fuso horário (horas em relação ao UTC)','number',desc='Brasília = -3, Amazonas = -4, Acre = -5.')]),
 OBJ('seo','Google e compartilhamento do link',[S('titulo','Título da aba e do Google'),T('descricao','Descrição para o Google'),T('descricao_compartilhar','Descrição ao compartilhar o link'),
    T('descricao_curta','Descrição curta (Twitter)'),IMG('imagem_compartilhar','Imagem que aparece ao compartilhar o link (1200x630)',media='imagens'),
    S('imagem_compartilhar_alt','Descrição dessa imagem'),IMG('imagem_loja','Foto da loja para o Google'),T('descricao_loja','Descrição da loja para o Google'),
    S('cor_tema','Cor da barra do navegador no celular','Ex.: #09090A')]),
 OBJ('cores','Cores (opcional)',[f('destaque','Dourado principal','string',desc='Ex.: #D4A24C. Deixe vazio para manter o padrão.'),S('destaque_claro','Dourado claro'),
    S('fundo','Fundo principal'),S('fundo_2','Fundo secundário'),S('texto','Cor do texto')]),
 OBJ('extras','Extras',[BOOL('mostrar_intro','Mostrar animação de abertura'),BOOL('mostrar_botao_whatsapp_flutuante','Mostrar botão flutuante do WhatsApp'),BOOL('mostrar_linhas_circuito','Mostrar linhas de circuito nas laterais')]),
]
cfg = {
 'media':[
  {'name':'fotos','label':'Fotos','input':'assets/fotos','output':'/assets/fotos','extensions':['webp','jpg','jpeg','png']},
  {'name':'imagens','label':'Logos e imagens do site','input':'assets/img','output':'/assets/img','extensions':['webp','jpg','jpeg','png','svg']},
  {'name':'videos','label':'Vídeos','input':'assets/video','output':'/assets/video','extensions':['mp4','webm','webp','jpg','jpeg','png']},
 ],
 'content':[
  {'name':'pagina','label':'Página inicial (seções, menu e rodapé)','type':'file','path':'content/pagina.json','format':'json','fields':pagina_fields},
  {'name':'config','label':'Configurações gerais (logos, contato, mensagens, Google)','type':'file','path':'content/config.json','format':'json','fields':config_fields},
 ],
}
root = os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
with open(os.path.join(root,'.pages.yml'),'w') as fh:
    fh.write('# Painel do Pages CMS (https://app.pagescms.org). Gerado por scripts/dev/gen_pages_yml.py\n')
    yaml.dump(cfg,fh,Dumper=D,allow_unicode=True,sort_keys=False,width=200,default_flow_style=False)
print('ok')

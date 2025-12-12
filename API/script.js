const cepInput = document.getElementById('cepInput');
const btnConsultarCep = document.getElementById('btnConsultarCep');
const resCep = document.getElementById('resCep');

const btnCarregarEstados = document.getElementById('btnCarregarEstados');
const btnLimparIbge = document.getElementById('btnLimparIbge');
const selEstados = document.getElementById('selEstados');
const selCidades = document.getElementById('selCidades');

const cidadeClimaInput = document.getElementById('cidadeClima');
const btnBuscarClima = document.getElementById('btnBuscarClima');
const btnUsarIbge = document.getElementById('btnUsarIbge');
const btnLimparClima = document.getElementById('btnLimparClima');
const resClima = document.getElementById('resClima');

btnConsultarCep.addEventListener('click', consultarCEP);
btnCarregarEstados.addEventListener('click', carregarEstados);
btnLimparIbge.addEventListener('click', limparIbge);
selEstados.addEventListener('change', carregarCidades);
btnBuscarClima.addEventListener('click', buscarClima);
btnUsarIbge.addEventListener('click', usarCidadeIbge);
btnLimparClima.addEventListener('click', () => {
  resClima.textContent = '';
  resClima.classList.add('hidden');
});

async function consultarCEP() {
  const cep = cepInput.value.replace(/\D/g, '');
  
  if (cep.length !== 8) {
    alert('Por favor, digite um CEP válido com 8 dígitos.');
    return;
  }

  mostrarResultado(resCep, 'Carregando...');

  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await response.json();

    if (data.erro) {
      mostrarResultado(resCep, 'CEP não encontrado.');
      return;
    }

    const texto = `Endereço: ${data.logradouro}
Bairro: ${data.bairro}
Cidade: ${data.localidade} - ${data.uf}
CEP: ${data.cep}`;
    
    mostrarResultado(resCep, texto);
  } catch (error) {
    mostrarResultado(resCep, 'Erro ao consultar API.');
  }
}

async function carregarEstados() {
  selEstados.innerHTML = '<option>Carregando...</option>';
  
  try {
    const response = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados');
    const estados = await response.json();
    
    estados.sort((a, b) => a.nome.localeCompare(b.nome));

    selEstados.innerHTML = '<option value="">Selecione...</option>';
    estados.forEach(estado => {
      const opt = document.createElement('option');
      opt.value = estado.id;
      opt.textContent = `${estado.nome} (${estado.sigla})`;
      selEstados.appendChild(opt);
    });
  } catch (error) {
    selEstados.innerHTML = '<option>Erro ao carregar</option>';
  }
}

async function carregarCidades() {
  const idEstado = selEstados.value;
  if (!idEstado) {
    selCidades.innerHTML = '<option>Selecione um estado...</option>';
    return;
  }

  selCidades.innerHTML = '<option>Carregando...</option>';

  try {
    const response = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${idEstado}/municipios`);
    const cidades = await response.json();

    selCidades.innerHTML = '<option value="">Selecione...</option>';
    cidades.forEach(cidade => {
      const opt = document.createElement('option');
      opt.value = cidade.nome;
      opt.textContent = cidade.nome;
      selCidades.appendChild(opt);
    });
  } catch (error) {
    selCidades.innerHTML = '<option>Erro ao carregar</option>';
  }
}

function limparIbge() {
  selEstados.innerHTML = '<option>Aguardando ação...</option>';
  selCidades.innerHTML = '<option>Selecione um estado...</option>';
}

async function buscarClima() {
  const cidade = cidadeClimaInput.value.trim();
  if (!cidade) {
    alert('Digite o nome de uma cidade.');
    return;
  }

  mostrarResultado(resClima, 'Buscando localização...');

  try {
    const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt`);
    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      mostrarResultado(resClima, 'Cidade não encontrada.');
      return;
    }

    const { latitude, longitude, name, admin1, country } = geoData.results[0];
    const nomeCompleto = `${name}, ${admin1 || ''} - ${country}`;

    const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&timezone=auto`);
    const weatherData = await weatherResponse.json();
    const current = weatherData.current_weather;

    const texto = `Local: ${nomeCompleto}
Temperatura: ${current.temperature}°C
Vento: ${current.windspeed} km/h
Condição: ${traduzirCodigoClima(current.weathercode)}`;

    mostrarResultado(resClima, texto);

  } catch (error) {
    mostrarResultado(resClima, 'Erro ao obter dados do clima.');
  }
}

function usarCidadeIbge() {
  const cidade = selCidades.value;
  const estadoTexto = selEstados.options[selEstados.selectedIndex]?.text || '';
  
  if (!cidade) {
    alert('Selecione uma cidade na seção do IBGE primeiro.');
    return;
  }

  const estadoSigla = estadoTexto.match(/\((.*?)\)/)?.[1] || '';
  cidadeClimaInput.value = estadoSigla ? `${cidade}, ${estadoSigla}` : cidade;
  buscarClima();
}

function mostrarResultado(elemento, texto) {
  elemento.classList.remove('hidden');
  elemento.textContent = texto;
}

function traduzirCodigoClima(code) {
  const map = {
    0: "Céu limpo", 1: "Predomínio de sol", 2: "Parcialmente nublado", 3: "Nublado",
    45: "Neblina", 48: "Neblina com geada", 51: "Garoa leve", 53: "Garoa moderada",
    55: "Garoa intensa", 61: "Chuva fraca", 63: "Chuva moderada", 65: "Chuva forte",
    71: "Neve fraca", 73: "Neve moderada", 75: "Neve forte", 77: "Granizo",
    80: "Pancadas de chuva leves", 81: "Pancadas de chuva moderadas", 82: "Pancadas violentas",
    95: "Tempestade", 96: "Tempestade com granizo leve", 99: "Tempestade com granizo forte"
  };
  return map[code] || "Desconhecido";
}
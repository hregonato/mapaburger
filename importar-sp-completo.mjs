import { createClient } from '@supabase/supabase-js'
import https from 'https'

const GOOGLE_API_KEY = 'AIzaSyDmDTG50XzhJkszsSGuXmuLw-hRKhDZPes'
const SUPABASE_URL   = 'https://komwoenmzlbbwmljcwuu.supabase.co'
const SUPABASE_KEY   = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtvbXdvZW5temxiYndtbGpjd3V1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTIwODU5NywiZXhwIjoyMDk2Nzg0NTk3fQ.MSAsEYTU6r03tH6e6O8K-01WcgkYXrc9Dycnyc3UZyQ'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

const BAIRROS = [
  'Santana', 'Tucuruvi', 'Vila Guilherme', 'Vila Maria', 'Casa Verde',
  'Freguesia do Ó', 'Brasilândia', 'Jaçanã', 'Tremembé', 'Vila Medeiros',
  'Mandaqui', 'Horto Florestal', 'Carandiru',
  'Moema', 'Vila Olímpia', 'Itaim Bibi', 'Brooklin',
  'Jabaquara', 'Sacomã', 'Ipiranga', 'Vila Mariana', 'Mirandópolis',
  'Planalto Paulista', 'Campo Belo', 'Cursino', 'Saúde', 'Interlagos',
  'Santo Amaro', 'Campo Grande', 'Capão Redondo', 'Vila Andrade', 'Morumbi',
  'Tatuapé', 'Mooca', 'Belém', 'Penha', 'Vila Formosa', 'Aricanduva',
  'Carrão', 'Vila Prudente', 'São Mateus', 'Itaquera', 'Guaianases',
  'Ermelino Matarazzo', 'São Miguel Paulista',
  'Pinheiros', 'Vila Madalena', 'Perdizes', 'Pompeia', 'Lapa', 'Barra Funda',
  'Alto de Pinheiros', 'Butantã', 'Rio Pequeno',
  'Consolação', 'Bela Vista', 'República', 'Sé', 'Liberdade', 'Bom Retiro',
  'Santa Cecília', 'Higienópolis', 'Jardins', 'Cerqueira César', 'Paulista',
  'Paraíso', 'Aclimação', 'Vila Buarque',
]

function extrairCidade(endereco) {
  // Google retorna endereços no formato: "Rua X, 123 - Bairro, Cidade - SP, CEP, Brasil"
  const partes = endereco.split(',')
  for (const parte of partes) {
    const p = parte.trim()
    // Procura padrão "Cidade - SP" ou "Cidade - Estado"
    if (p.includes(' - SP') || p.includes(' - RJ') || p.includes(' - MG')) {
      return p.split(' - ')[0].trim()
    }
  }
  return 'São Paulo'
}

function getZona(lat, lng) {
  if (lat > -23.52) return 'Zona Norte'
  if (lat < -23.59) return 'Zona Sul'
  if (lng > -46.60) return 'Zona Leste'
  if (lng < -46.68) return 'Zona Oeste'
  return 'Centro'
}

function httpPost(path, data) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data)
    const options = {
      hostname: 'places.googleapis.com',
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_API_KEY,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,places.rating,places.types,places.id',
        'Content-Length': Buffer.byteLength(body)
      }
    }
    const req = https.request(options, res => {
      let d = ''
      res.on('data', c => d += c)
      res.on('end', () => resolve(JSON.parse(d)))
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

async function buscarBairro(bairro) {
  try {
    const result = await httpPost('/v1/places:searchText', {
      textQuery: `hamburgueria ${bairro} São Paulo`,
      locationBias: {
        circle: { center: { latitude: -23.5505, longitude: -46.6333 }, radius: 35000.0 }
      },
      maxResultCount: 20,
      languageCode: 'pt-BR'
    })
    return result.places || []
  } catch(e) { return [] }
}

async function main() {
  console.log('='.repeat(55))
  console.log('IMPORTADOR SP COMPLETO — ' + BAIRROS.length + ' bairros')
  console.log('='.repeat(55))

  const todos = new Map()
  let i = 0

  for (const bairro of BAIRROS) {
    i++
    process.stdout.write(`[${i}/${BAIRROS.length}] ${bairro}... `)
    const lugares = await buscarBairro(bairro)
    let novos = 0
    for (const l of lugares) {
      if (l.id && !todos.has(l.id)) { todos.set(l.id, l); novos++ }
    }
    console.log(`${lugares.length} resultados, ${novos} novos (total: ${todos.size})`)
    await sleep(300)
  }

  console.log(`\nTotal único: ${todos.size}`)

  const registros = []
  for (const lugar of todos.values()) {
    const nome = lugar.displayName?.text?.trim()
    if (!nome) continue
    const lat = lugar.location?.latitude || 0
    const lng = lugar.location?.longitude || 0
    if (!lat || !lng) continue
    const endereco = lugar.formattedAddress || ''
    const cidade = extrairCidade(endereco)
    const partes = endereco.split(',')
    const bairro = partes.length > 1 ? partes[1].trim() : ''
    const nomeLower = nome.toLowerCase()
    let estilo = 'Burger Alto'
    if (nomeLower.includes('smash')) estilo = 'Smash'
    else if (lugar.types?.includes('restaurant') && !nomeLower.includes('burger') && !nomeLower.includes('hamburguer')) estilo = 'Restaurante com Burger'

    registros.push({
      nome, bairro, endereco, cidade,
      zona: getZona(lat, lng),
      estilo,
      operacao: 'Salão e Delivery',
      nota_google: lugar.rating || 0,
      lat, lng,
      publicado: true,
      google_place_id: lugar.id
    })
  }

  // Mostrar distribuição por cidade
  const cidades = {}
  registros.forEach(r => { cidades[r.cidade] = (cidades[r.cidade] || 0) + 1 })
  console.log('\nDistribuição por cidade:')
  Object.entries(cidades).sort((a,b) => b[1]-a[1]).forEach(([c,n]) => console.log(`  ${c}: ${n}`))

  console.log(`\nSalvando ${registros.length} registros...`)
  let salvos = 0, erros = 0
  for (let i = 0; i < registros.length; i += 50) {
    const lote = registros.slice(i, i + 50)
    const { error } = await supabase.from('hamburguerias').upsert(lote, { onConflict: 'google_place_id' })
    if (error) { erros++; console.log(`  Erro: ${error.message}`) }
    else { salvos += lote.length; console.log(`  ${salvos}/${registros.length} salvos`) }
    await sleep(200)
  }

  console.log('\n' + '='.repeat(55))
  console.log(`CONCLUÍDO: ${salvos} salvas, ${erros} erros`)
  console.log('='.repeat(55))
}

main()

import { createClient } from '@supabase/supabase-js'
import https from 'https'

const GOOGLE_API_KEY = 'AIzaSyDmDTG50XzhJkszsSGuXmuLw-hRKhDZPes'
const SUPABASE_URL   = 'https://komwoenmzlbbwmljcwuu.supabase.co'
const SUPABASE_KEY   = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtvbXdvZW5temxiYndtbGpjd3V1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTIwODU5NywiZXhwIjoyMDk2Nzg0NTk3fQ.MSAsEYTU6r03tH6e6O8K-01WcgkYXrc9Dycnyc3UZyQ'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

function getZona(lat, lng) {
  if (lat > -23.52) return 'Zona Norte'
  if (lat < -23.59) return 'Zona Sul'
  if (lng > -46.60) return 'Zona Leste'
  if (lng < -46.68) return 'Zona Oeste'
  return 'Centro'
}

function httpPost(url, data) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data)
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_API_KEY,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,places.rating,places.types,places.id,nextPageToken',
        'Content-Length': Buffer.byteLength(body)
      }
    }
    const req = https.request(options, res => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => resolve(JSON.parse(data)))
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

async function buscar(termo) {
  const result = await httpPost('https://places.googleapis.com/v1/places:searchText', {
    textQuery: termo,
    locationBias: {
      circle: { center: { latitude: -23.5505, longitude: -46.6333 }, radius: 30000.0 }
    },
    maxResultCount: 20,
    languageCode: 'pt-BR'
  })
  return result.places || []
}

async function main() {
  console.log('='.repeat(50))
  console.log('IMPORTADOR — Google Places → Supabase')
  console.log('='.repeat(50))

const termos = [
  'hamburgueria Zona Norte São Paulo',
  'hamburgueria Santana São Paulo',
  'hamburgueria Tucuruvi São Paulo',
  'hamburgueria Vila Guilherme São Paulo',
  'hamburgueria Zona Sul São Paulo',
  'hamburgueria Moema São Paulo',
  'hamburgueria Santo André São Paulo',
  'hamburgueria Brooklin São Paulo',
  ]

  const todos = new Map()
  for (const termo of termos) {
    console.log(`\nBuscando: "${termo}"...`)
    try {
      const lugares = await buscar(termo)
      console.log(`  → ${lugares.length} resultados`)
      for (const l of lugares) {
        if (l.id && !todos.has(l.id)) todos.set(l.id, l)
      }
    } catch(e) { console.log(`  Erro: ${e.message}`) }
    await sleep(500)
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
    const partes = endereco.split(',')
    const bairro = partes.length > 1 ? partes[1].trim() : ''
    const nota = lugar.rating || 0
    const nomeLower = nome.toLowerCase()
    let estilo = 'Burger Alto'
    if (nomeLower.includes('smash')) estilo = 'Smash'
    else if (lugar.types?.includes('restaurant') && !nomeLower.includes('burger')) estilo = 'Restaurante com Burger'

    registros.push({
      nome, bairro, endereco,
      zona: getZona(lat, lng),
      estilo,
      operacao: 'Salão e Delivery',
      nota_google: nota,
      lat, lng,
      publicado: false,
      google_place_id: lugar.id
    })
  }

  console.log(`Salvando ${registros.length} registros no Supabase...`)

  let salvos = 0
  for (let i = 0; i < registros.length; i += 50) {
    const lote = registros.slice(i, i + 50)
    const { error } = await supabase.from('hamburguerias').upsert(lote, { onConflict: 'google_place_id' })
    if (error) console.log(`  Erro lote ${i/50+1}: ${error.message}`)
    else { salvos += lote.length; console.log(`  Lote ${i/50+1}: ${salvos}/${registros.length} salvos`) }
    await sleep(300)
  }

  console.log('\n' + '='.repeat(50))
  console.log(`CONCLUÍDO: ${salvos} hamburguerias no Supabase`)
  console.log('Todas com publicado = false — revise e publique no Supabase')
  console.log('='.repeat(50))
}

main()

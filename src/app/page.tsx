'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase'

type Hamburgueria = {
  id: string
  nome: string
  bairro: string
  zona: string
  endereco: string
  lat: number
  lng: number
  estilo: string
  operacao: string
  nota_google: number
  whatsapp: string
  cardapio_url: string
  instagram_url: string
  instagram_seguidores: number
  movimento: string
  ticket_medio: string
  num_unidades: number
  e_franquia: boolean
  qualidade_marca: string
  no_ifood: boolean
  no_rappi: boolean
  tem_fila: boolean
  tem_site: boolean
  cidade: string
  promocoes?: { titulo: string; descricao: string }[]
}

const CORES: Record<string, string> = {
  'Burger Alto': '#1a6b9a',
  'Smash': '#c8392b',
  'Restaurante com Burger': '#8e3a8e',
  'Variado': '#1D9E75',
  'Fast Food': '#e67e22',
}

export default function Home() {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)
  const markersRef = useRef<any[]>([])
  const circleRef = useRef<any>(null)
  const [burgers, setBurgers] = useState<Hamburgueria[]>([])
  const [filtered, setFiltered] = useState<Hamburgueria[]>([])
  const [selected, setSelected] = useState<Hamburgueria | null>(null)
  const [tab, setTab] = useState<'lista' | 'bi'>('lista')
  const [filters, setFilters] = useState({ cidade: '', zona: '', estilo: '', operacao: '', nota: '0', ticket: '', franquia: '' })
  const [leafletLoaded, setLeafletLoaded] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    setMounted(true)
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    const supabase = createClient()
    const fetchAll = async () => {
      let all: Hamburgueria[] = []
      let from = 0
      const pageSize = 1000
      while (true) {
        const { data } = await supabase
          .from('hamburguerias')
          .select('*, promocoes(titulo, descricao)')
          .eq('publicado', true)
          .range(from, from + pageSize - 1)
        if (!data || data.length === 0) break
        all = [...all, ...data]
        if (data.length < pageSize) break
        from += pageSize
      }
      setBurgers(all)
      setFiltered(all)
    }
    fetchAll()
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
    document.head.appendChild(link)
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.onload = () => setLeafletLoaded(true)
    document.head.appendChild(script)
  }, [])

  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || mapInstanceRef.current) return
    const L = (window as any).L
    const map = L.map(mapRef.current).setView([-23.5505, -46.6333], 12)
    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      attribution: '© Google Maps', maxZoom: 20,
    }).addTo(map)
    mapInstanceRef.current = map
  }, [leafletLoaded])

  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current) return
    const L = (window as any).L
    markersRef.current.forEach(m => m.remove())
    markersRef.current = []
    filtered.forEach(b => {
      if (!b.lat || !b.lng) return
      const cor = CORES[b.estilo] || '#888'
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:13px;height:13px;border-radius:50%;background:' + cor + ';border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>',
        iconSize: [13, 13], iconAnchor: [6.5, 6.5], popupAnchor: [0, -10],
      })
      const rotaBtn = '<a href="https://www.google.com/maps/dir/?api=1&destination=' + b.lat + ',' + b.lng + '" target="_blank" style="font-size:11px;padding:5px 10px;border-radius:6px;background:#4285F4;color:#fff;text-decoration:none;display:inline-block;margin:2px">Rota</a>'
      const whatsBtn = b.whatsapp ? '<a href="https://wa.me/55' + b.whatsapp.replace(/\D/g,'') + '" target="_blank" style="font-size:11px;padding:5px 10px;border-radius:6px;background:#25D366;color:#fff;text-decoration:none;display:inline-block;margin:2px">WhatsApp</a>' : ''
      const igBtn = b.instagram_url ? '<a href="' + b.instagram_url + '" target="_blank" style="font-size:11px;padding:5px 10px;border-radius:6px;background:#c13584;color:#fff;text-decoration:none;display:inline-block;margin:2px">Instagram</a>' : ''
      const nota = b.nota_google > 0 ? '<div style="font-size:12px;font-weight:600;color:#c8392b;margin-bottom:6px">★ ' + b.nota_google + ' no Google</div>' : ''
      const ticket = b.ticket_medio ? '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:#e8f4fb;color:#0c5380">' + b.ticket_medio + '</span> ' : ''
      const franquia = b.e_franquia ? '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:#fbeaf0;color:#72243e">Franquia</span> ' : ''
      const ifoodTag = b.no_ifood ? '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:#fff0e0;color:#c35200">iFood</span> ' : ''
      const rappiTag = b.no_rappi ? '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:#fff0e0;color:#ff6300">Rappi</span> ' : ''
      const movCor = b.movimento === 'cheio' ? '#c8392b' : b.movimento === 'moderado' ? '#e8a020' : b.movimento === 'tranquilo' ? '#1D9E75' : ''
      const movTag = movCor ? '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:' + movCor + '20;color:' + movCor + '">' + b.movimento + '</span> ' : ''
      const unidades = b.num_unidades > 1 ? '<div style="font-size:11px;color:#888;margin-bottom:4px">' + b.num_unidades + ' unidades</div>' : ''
      const seguidores = b.instagram_seguidores > 0 ? '<div style="font-size:11px;color:#c13584;margin-bottom:6px">📷 ' + (b.instagram_seguidores >= 1000 ? (b.instagram_seguidores/1000).toFixed(1) + 'k' : b.instagram_seguidores) + ' seguidores</div>' : ''
      const popupContent = '<div style="font-family:system-ui;min-width:220px;padding:4px 0">'
        + '<div style="font-weight:700;font-size:14px;margin-bottom:2px">' + b.nome + '</div>'
        + '<div style="font-size:11px;color:#888;margin-bottom:6px">' + (b.endereco || b.bairro + ' · ' + b.zona) + '</div>'
        + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px">'
        + '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:#fef3e2;color:#7a4500">' + b.estilo + '</span>'
        + '<span style="font-size:10px;padding:2px 7px;border-radius:99px;background:#eaf3e8;color:#1a5c16">' + b.operacao + '</span>'
        + ticket + franquia + ifoodTag + rappiTag + movTag
        + '</div>'
        + nota
        + seguidores
        + unidades
        + '<div>' + whatsBtn + igBtn + rotaBtn + '</div>'
        + '</div>'
      const marker = L.marker([b.lat, b.lng], { icon })
      marker.bindPopup(popupContent, { maxWidth: 300 })
      marker.on('click', () => setSelected(b))
      marker.addTo(mapInstanceRef.current)
      markersRef.current.push(marker)
    })
  }, [filtered, leafletLoaded])

  useEffect(() => {
    const nota = parseFloat(filters.nota) || 0
    setFiltered(burgers.filter(b =>
      (!filters.cidade || b.cidade === filters.cidade) &&
      (!filters.zona || b.zona === filters.zona) &&
      (!filters.estilo || b.estilo === filters.estilo) &&
      (!filters.operacao || b.operacao === filters.operacao) &&
      (!filters.ticket || b.ticket_medio === filters.ticket) &&
      (!filters.franquia || (filters.franquia === 'sim' ? b.e_franquia : !b.e_franquia)) &&
      (b.nota_google >= nota)
    ))
  }, [filters, burgers])

  // Ao selecionar hamburgueria: abre popup e desenha círculo de 5km
  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current || !selected) return
    const L = (window as any).L

    // Remove círculo anterior
    if (circleRef.current) { circleRef.current.remove(); circleRef.current = null }

    // Desenha novo círculo
    circleRef.current = L.circle([selected.lat, selected.lng], {
      radius: 5000,
      color: '#c8392b',
      fillColor: '#c8392b',
      fillOpacity: 0.08,
      weight: 1.5,
    }).addTo(mapInstanceRef.current)

    // Abre o popup do marker correspondente
    const marker = markersRef.current.find((_, i) => filtered[i]?.id === selected.id)
    if (marker) marker.openPopup()
  }, [selected, leafletLoaded])

  const cidades = [...new Set(burgers.map(b => b.cidade))].filter(Boolean).sort()
  const zonas = [...new Set(burgers.map(b => b.zona))].filter(Boolean).sort()
  const estilos = [...new Set(burgers.map(b => b.estilo))].filter(Boolean).sort()
  const operacoes = [...new Set(burgers.map(b => b.operacao))].filter(Boolean).sort()

  // BI calculations
  const porZona = zonas.map(z => ({
    zona: z,
    total: burgers.filter(b => b.zona === z).length,
    notaMedia: burgers.filter(b => b.zona === z && b.nota_google > 0).reduce((a, b, _, arr) => a + b.nota_google / arr.length, 0),
    estilos: {
      smash: burgers.filter(b => b.zona === z && b.estilo === 'Smash').length,
      alto: burgers.filter(b => b.zona === z && b.estilo === 'Burger Alto').length,
      rest: burgers.filter(b => b.zona === z && b.estilo === 'Restaurante com Burger').length,
    }
  })).sort((a, b) => b.total - a.total)

  const totalEstilos = estilos.map(e => ({
    estilo: e,
    total: burgers.filter(b => b.estilo === e).length,
    pct: Math.round(burgers.filter(b => b.estilo === e).length / burgers.length * 100)
  })).sort((a, b) => b.total - a.total)

  const notaMedia = burgers.filter(b => b.nota_google > 0).reduce((a, b, _, arr) => a + b.nota_google / arr.length, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #eee', padding: '0 20px', height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, background: '#c8392b', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14 }}>B</div>
          <span style={{ fontWeight: 600, fontSize: 15 }}>Burger<span style={{ color: '#c8392b' }}>Map</span> SP</span>
        </div>
        <span style={{ fontSize: 12, color: '#888' }}>{filtered.length} hamburguerias</span>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>

        {/* BOTTOM SHEET MOBILE */}
        {mounted && isMobile && (
          <>
            {/* Botão flutuante para abrir */}
            {!sheetOpen && (
              <button
                onClick={() => setSheetOpen(true)}
                style={{
                  position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)',
                  zIndex: 1000, background: '#c8392b', color: '#fff', border: 'none',
                  borderRadius: 99, padding: '10px 20px', fontSize: 13, fontWeight: 600,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.25)', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                ☰ Ver lista ({filtered.length})
              </button>
            )}

            {/* Sheet */}
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 999,
              background: '#fff', borderRadius: '16px 16px 0 0',
              boxShadow: '0 -4px 24px rgba(0,0,0,0.15)',
              transform: sheetOpen ? 'translateY(0)' : 'translateY(100%)',
              transition: 'transform 0.3s ease',
              height: '75vh', display: 'flex', flexDirection: 'column',
            }}>
              {/* Handle */}
              <div
                onClick={() => setSheetOpen(false)}
                style={{ padding: '12px 0 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', flexShrink: 0 }}
              >
                <div style={{ width: 36, height: 4, borderRadius: 2, background: '#ddd', marginBottom: 8 }} />
                <span style={{ fontSize: 11, color: '#aaa' }}>Fechar ↓</span>
              </div>

              {/* Busca */}
              <div style={{ padding: '0 12px 8px', flexShrink: 0 }}>
                <input
                  placeholder="Buscar por nome ou bairro..."
                  onChange={e => {
                    const v = e.target.value.toLowerCase()
                    setFiltered(burgers.filter(b =>
                      b.nome.toLowerCase().includes(v) || b.bairro?.toLowerCase().includes(v)
                    ))
                  }}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #eee', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>

              {/* Filtros */}
              <div style={{ padding: '0 12px 8px', borderBottom: '1px solid #eee', flexShrink: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    { id: 'zona', label: 'Zona', opts: zonas },
                    { id: 'estilo', label: 'Estilo', opts: estilos },
                  ].map(f => (
                    <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <label style={{ fontSize: 10, color: '#999', textTransform: 'uppercase' }}>{f.label}</label>
                      <select value={(filters as any)[f.id]} onChange={e => setFilters(p => ({ ...p, [f.id]: e.target.value }))}
                        style={{ fontSize: 12, padding: '5px 8px', border: '1px solid #eee', borderRadius: 6, background: '#fafafa' }}>
                        <option value="">Todos</option>
                        {f.opts.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista */}
              <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
                {filtered.map(b => (
                  <div key={b.id} onClick={() => { setSelected(b); setSheetOpen(false) }} style={{
                    padding: '10px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
                    background: selected?.id === b.id ? '#fff5f5' : 'transparent',
                    border: selected?.id === b.id ? '1px solid #c8392b' : '1px solid transparent',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{b.nome}</div>
                      {b.nota_google > 0 && <span style={{ fontSize: 11, color: '#c8392b', fontWeight: 600 }}>★ {b.nota_google}</span>}
                    </div>
                    <div style={{ fontSize: 11, color: '#999', marginBottom: 5 }}>{b.bairro} · {b.zona}</div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#fef3e2', color: '#7a4500' }}>{b.estilo}</span>
                      <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#eaf3e8', color: '#1a5c16' }}>{b.operacao}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* SIDEBAR DESKTOP */}
        <div style={{ width: (mounted && isMobile) ? 0 : 320, background: '#fff', borderRight: (mounted && isMobile) ? 'none' : '1px solid #eee', display: (mounted && isMobile) ? 'none' : 'flex', flexDirection: 'column', flexShrink: 0 }}>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #eee', flexShrink: 0 }}>
            {(['lista', 'bi'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, padding: '10px 0', fontSize: 12, fontWeight: 500, border: 'none', cursor: 'pointer',
                background: tab === t ? '#fff' : '#fafafa',
                color: tab === t ? '#c8392b' : '#888',
                borderBottom: tab === t ? '2px solid #c8392b' : '2px solid transparent',
              }}>
                {t === 'lista' ? 'Mapa' : 'Inteligência'}
              </button>
            ))}
          </div>

          {tab === 'lista' && (
            <>
              <div style={{ padding: '10px 12px', borderBottom: '1px solid #eee', flexShrink: 0 }}>
                <input
                  placeholder="Buscar por nome ou bairro..."
                  onChange={e => {
                    const v = e.target.value.toLowerCase()
                    setFiltered(burgers.filter(b =>
                      b.nome.toLowerCase().includes(v) || b.bairro?.toLowerCase().includes(v)
                    ))
                  }}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #eee', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ padding: '10px 12px', borderBottom: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    { id: 'cidade', label: 'Cidade', opts: cidades },
                  { id: 'zona', label: 'Zona', opts: zonas },
                    { id: 'estilo', label: 'Estilo', opts: estilos },
                    { id: 'operacao', label: 'Operação', opts: operacoes },
                  ].map(f => (
                    <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <label style={{ fontSize: 10, color: '#999', textTransform: 'uppercase', letterSpacing: '0.4px' }}>{f.label}</label>
                      <select value={(filters as any)[f.id]} onChange={e => setFilters(p => ({ ...p, [f.id]: e.target.value }))}
                        style={{ fontSize: 12, padding: '5px 8px', border: '1px solid #eee', borderRadius: 6, background: '#fafafa' }}>
                        <option value="">Todos</option>
                        {f.opts.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    </div>
                  ))}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <label style={{ fontSize: 10, color: '#999', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Ticket</label>
                    <select value={filters.ticket} onChange={e => setFilters(p => ({ ...p, ticket: e.target.value }))}
                      style={{ fontSize: 12, padding: '5px 8px', border: '1px solid #eee', borderRadius: 6, background: '#fafafa' }}>
                      <option value="">Todos</option>
                      <option value="R$20-40">R$20-40</option>
                      <option value="R$40-80">R$40-80</option>
                      <option value="R$80+">R$80+</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <label style={{ fontSize: 10, color: '#999', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Nota mín.</label>
                    <select value={filters.nota} onChange={e => setFilters(p => ({ ...p, nota: e.target.value }))}
                      style={{ fontSize: 12, padding: '5px 8px', border: '1px solid #eee', borderRadius: 6, background: '#fafafa' }}>
                      <option value="0">Qualquer</option>
                      <option value="4">4.0+</option>
                      <option value="4.3">4.3+</option>
                      <option value="4.5">4.5+</option>
                      <option value="4.7">4.7+</option>
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
                {filtered.map(b => (
                  <div key={b.id} onClick={() => setSelected(b)} style={{
                    padding: '10px 12px', borderRadius: 8, cursor: 'pointer', marginBottom: 4,
                    background: selected?.id === b.id ? '#fff5f5' : 'transparent',
                    border: selected?.id === b.id ? '1px solid #c8392b' : '1px solid transparent',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{b.nome}</div>
                      {b.nota_google > 0 && <span style={{ fontSize: 11, color: '#c8392b', fontWeight: 600 }}>★ {b.nota_google}</span>}
                    </div>
                    <div style={{ fontSize: 11, color: '#999', marginBottom: 5 }}>{b.bairro} · {b.zona}</div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#fef3e2', color: '#7a4500' }}>{b.estilo}</span>
                      <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#eaf3e8', color: '#1a5c16' }}>{b.operacao}</span>
                      {b.ticket_medio && <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#e8f4fb', color: '#0c5380' }}>{b.ticket_medio}</span>}
                      {b.no_ifood && <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#fff0e0', color: '#c35200' }}>iFood</span>}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'bi' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
              {/* Resumo geral */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Visão geral</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  {[
                    { val: burgers.length, lbl: 'total' },
                    { val: notaMedia.toFixed(1), lbl: 'nota média' },
                    { val: zonas.length, lbl: 'zonas' },
                  ].map(s => (
                    <div key={s.lbl} style={{ background: '#fafafa', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#1a1a18' }}>{s.val}</div>
                      <div style={{ fontSize: 10, color: '#999', marginTop: 2 }}>{s.lbl}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Por estilo */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Distribuição por estilo</div>
                {totalEstilos.map(e => (
                  <div key={e.estilo} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                      <span>{e.estilo}</span>
                      <span style={{ color: '#888' }}>{e.total} ({e.pct}%)</span>
                    </div>
                    <div style={{ height: 5, background: '#eee', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: e.pct + '%', background: CORES[e.estilo] || '#888', borderRadius: 3 }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Por zona */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Por zona</div>
                {porZona.map(z => (
                  <div key={z.zona} style={{ background: '#fafafa', borderRadius: 8, padding: '10px 12px', marginBottom: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{z.zona}</span>
                      <span style={{ fontSize: 12, color: '#888' }}>{z.total} lugares</span>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 5 }}>
                      {z.estilos.smash > 0 && <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#fef3e2', color: '#7a4500' }}>Smash: {z.estilos.smash}</span>}
                      {z.estilos.alto > 0 && <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#e8f4fb', color: '#0c5380' }}>Alto: {z.estilos.alto}</span>}
                      {z.estilos.rest > 0 && <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 99, background: '#fbeaf0', color: '#72243e' }}>Rest: {z.estilos.rest}</span>}
                    </div>
                    {z.notaMedia > 0 && (
                      <div style={{ fontSize: 11, color: '#c8392b' }}>★ {z.notaMedia.toFixed(1)} média</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        {/* FIM SIDEBAR DESKTOP */}

        {/* MAPA - ocupa tela toda no mobile */}
        <div style={{ flex: 1, position: 'relative' }}>
          <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
        </div>
      </div>
    </div>
  )
}

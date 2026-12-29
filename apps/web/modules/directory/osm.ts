// ============================================================================
// modules/directory/osm.ts — real places of Ensenada from OpenStreetMap.
//
// Data © OpenStreetMap contributors, ODbL (credited in the footer and on place maps).
// Read four times a day through the /api/content/places list; it comes from the public Overpass API.
// ============================================================================
import { slugify } from '@/lib/utils'
import type { PlaceType } from './types'

export interface OsmPlaceRow {
  osm_id: string
  place_type: PlaceType
  category_module: string | null
  category_slug: string | null
  name_es: string
  name_en: string | null
  slug: string
  short_desc_es: string
  address: string | null
  neighborhood: string | null
  latitude: number
  longitude: number
  phone: string | null
  website: string | null
}

type Tags = Record<string, string | undefined>
export interface OsmElement { type: 'node' | 'way' | 'relation'; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags }

// City, Maneadero, Punta Banda / La Bufadora, El Sauzal and Valle de Guadalupe (S, W, N, E).
const BBOX = '31.65,-116.80,32.15,-116.45'
// Beaches are few and spread out, so look along the whole coast near the city.
const COAST = '31.20,-117.00,32.25,-116.30'
// The main server (overpass-api.de) turns away big clouds like the one Vercel runs on, so we use this public one.
const SERVER = 'https://overpass.private.coffee/api/interpreter'
const RETRY_WAIT_MS = [5_000, 15_000]

type Kind = [type: PlaceType, module: string | null, category: string | null, label: string]
const biz = (category: string, label: string): Kind => ['business', 'businesses', category, label]
const food = (label: string): Kind => ['restaurant', null, null, label]

const AMENITY: Record<string, Kind> = {
  restaurant: food('Restaurante'), fast_food: food('Comida rápida'), cafe: food('Cafetería'),
  bar: food('Bar'), pub: food('Bar'), ice_cream: food('Heladería'), food_court: food('Zona de comida'),
  pharmacy: biz('salud', 'Farmacia'), clinic: biz('salud', 'Clínica'), hospital: biz('salud', 'Hospital'),
  doctors: biz('salud', 'Consultorio médico'), dentist: biz('salud', 'Dentista'), veterinary: biz('salud', 'Veterinaria'),
  // No schools / preschools: hundreds of bulk-imported entries with broken names would bury everything else.
  college: biz('educacion', 'Escuela'), university: biz('educacion', 'Universidad'),
  library: biz('educacion', 'Biblioteca'), language_school: biz('educacion', 'Escuela de idiomas'),
  fuel: biz('automotriz', 'Gasolinera'), car_wash: biz('automotriz', 'Autolavado'), car_rental: biz('automotriz', 'Renta de autos'),
  bank: biz('finanzas', 'Banco'), bureau_de_change: biz('finanzas', 'Casa de cambio'),
  cinema: biz('entretenimiento', 'Cine'), theatre: biz('entretenimiento', 'Teatro'), nightclub: biz('entretenimiento', 'Club nocturno'),
  arts_centre: biz('entretenimiento', 'Centro cultural'), events_venue: biz('entretenimiento', 'Salón de eventos'),
  townhall: biz('gobierno', 'Oficina de gobierno'), post_office: biz('gobierno', 'Correos'), police: biz('gobierno', 'Policía'),
  fire_station: biz('gobierno', 'Bomberos'), courthouse: biz('gobierno', 'Juzgado'),
  marketplace: biz('tiendas', 'Mercado'),
}
const SHOP: Record<string, Kind> = {
  supermarket: biz('tiendas', 'Supermercado'), convenience: biz('tiendas', 'Tienda de conveniencia'), clothes: biz('tiendas', 'Tienda de ropa'),
  shoes: biz('tiendas', 'Zapatería'), bakery: biz('tiendas', 'Panadería'), butcher: biz('tiendas', 'Carnicería'), seafood: biz('tiendas', 'Pescadería'),
  greengrocer: biz('tiendas', 'Frutería'), mall: biz('tiendas', 'Centro comercial'), department_store: biz('tiendas', 'Tienda departamental'),
  wine: biz('tiendas', 'Tienda de vinos'), alcohol: biz('tiendas', 'Licorería'), florist: biz('tiendas', 'Florería'), books: biz('tiendas', 'Librería'),
  car: biz('automotriz', 'Venta de autos'), car_repair: biz('automotriz', 'Taller mecánico'), car_parts: biz('automotriz', 'Refacciones'),
  tyres: biz('automotriz', 'Llantera'), motorcycle: biz('automotriz', 'Motocicletas'),
  hairdresser: biz('belleza', 'Peluquería'), beauty: biz('belleza', 'Salón de belleza'), cosmetics: biz('belleza', 'Cosméticos'), massage: biz('belleza', 'Masajes'),
  hardware: biz('construccion', 'Ferretería'), doityourself: biz('construccion', 'Ferretería'), furniture: biz('construccion', 'Mueblería'), paint: biz('construccion', 'Pinturas'),
  computer: biz('tecnologia', 'Computadoras'), electronics: biz('tecnologia', 'Electrónica'), mobile_phone: biz('tecnologia', 'Celulares'),
  optician: biz('salud', 'Óptica'), laundry: biz('servicios', 'Lavandería'), dry_cleaning: biz('servicios', 'Tintorería'),
  travel_agency: biz('turismo-hospedaje', 'Agencia de viajes'), copyshop: biz('servicios', 'Copias e impresión'),
}
const TOURISM: Record<string, Kind> = {
  hotel: biz('turismo-hospedaje', 'Hotel'), motel: biz('turismo-hospedaje', 'Motel'), hostel: biz('turismo-hospedaje', 'Hostal'),
  guest_house: biz('turismo-hospedaje', 'Casa de huéspedes'), chalet: biz('turismo-hospedaje', 'Cabañas'), apartment: biz('turismo-hospedaje', 'Hospedaje'),
  camp_site: biz('turismo-hospedaje', 'Campamento'), caravan_site: biz('turismo-hospedaje', 'Parque para casas rodantes'),
  attraction: ['attraction', 'tourism', 'aventura', 'Atractivo turístico'], viewpoint: ['attraction', 'tourism', 'aventura', 'Mirador'],
  museum: ['attraction', 'tourism', 'historia', 'Museo'], gallery: ['attraction', 'tourism', 'historia', 'Galería de arte'],
  zoo: ['attraction', 'tourism', 'aventura', 'Zoológico'], aquarium: ['attraction', 'tourism', 'marina', 'Acuario'],
}
const WINERY: Kind = ['business', 'tourism', 'vino', 'Vinícola']

const has = (table: Record<string, Kind>, key: string | undefined) =>
  key && Object.hasOwn(table, key) ? table[key] : undefined

function kindOf(t: Tags): Kind | undefined {
  if (t.craft === 'winery' || t.shop === 'winery') return WINERY
  if (t.natural === 'beach' || t.leisure === 'beach_resort') return ['beach', null, null, 'Playa']
  if (t.leisure === 'park') return ['park', null, null, 'Parque']
  if (t.leisure === 'nature_reserve') return ['nature_spot', null, null, 'Reserva natural']
  if (t.leisure === 'fitness_centre' || t.leisure === 'sports_centre') return biz('salud', 'Gimnasio y deporte')
  return has(TOURISM, t.tourism) ?? has(AMENITY, t.amenity) ?? has(SHOP, t.shop) ?? (t.shop && t.shop !== 'no' && t.shop !== 'vacant' ? biz('tiendas', 'Tienda') : undefined)
}

const CUISINE: Record<string, string> = {
  mexican: 'comida mexicana', seafood: 'mariscos', fish: 'pescado', tacos: 'tacos', taco: 'tacos', pizza: 'pizza', chinese: 'comida china',
  japanese: 'comida japonesa', sushi: 'sushi', italian: 'comida italiana', burger: 'hamburguesas', chicken: 'pollo', coffee_shop: 'café',
  american: 'comida americana', steak_house: 'cortes de carne', barbecue: 'asados', sandwich: 'sándwiches', breakfast: 'desayunos',
  mediterranean: 'comida mediterránea', french: 'comida francesa', korean: 'comida coreana', asian: 'comida asiática', regional: 'cocina regional', ice_cream: 'helados',
}
const cuisines = (raw: string | undefined) =>
  [...new Set((raw ?? '').split(/[;,]/).map(c => CUISINE[c.trim().toLowerCase()]).filter(Boolean))].slice(0, 3).join(', ')

const text = (v: string | undefined, max: number) => v?.replace(/\s+/g, ' ').trim().slice(0, max) || null

function webUrl(raw: string | undefined): string | null {
  const v = raw?.split(';')[0]?.trim()
  if (!v) return null
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`)
    if (/(^|\.)(facebook|instagram)\.com$/.test(u.hostname) && u.pathname === '/') return null // no real page
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.toString().slice(0, 300) : null
  } catch {
    return null
  }
}

function phoneOf(raw: string | undefined): string | null {
  const v = raw?.split(/[;,/]/)[0]?.trim() ?? ''
  return v.replace(/\D/g, '').length >= 7 && /^[+\d\s().-]+$/.test(v) ? v.slice(0, 25) : null
}

export function toPlace(el: OsmElement): OsmPlaceRow | null {
  const t = el.tags ?? {}
  const name = text(t['name:es'] ?? t.name, 120)
  const latitude = el.lat ?? el.center?.lat
  const longitude = el.lon ?? el.center?.lon
  const kind = kindOf(t)
  if (!name || latitude == null || longitude == null || !kind) return null
  if (t.access === 'private' || t.disused === 'yes' || t.abandoned === 'yes') return null

  const [place_type, category_module, category_slug, label] = kind
  if (name.includes('\uFFFD') || slugify(name) === slugify(label)) return null // broken or just "Cafetería"
  const osm_id = `${el.type[0]}${el.id}`
  const extra = place_type === 'restaurant' ? cuisines(t.cuisine) : ''
  const neighborhood = text(t['addr:suburb'] ?? t['addr:neighbourhood'], 100)
  return {
    osm_id, place_type, category_module, category_slug, name_es: name, name_en: text(t['name:en'], 120),
    slug: `${slugify(name).slice(0, 80).replace(/-+$/, '') || 'lugar'}-${osm_id}`,
    short_desc_es: `${label}${extra ? ` · ${extra}` : ''}`,
    address: text([t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' '), 300),
    neighborhood, latitude, longitude,
    phone: phoneOf(t.phone ?? t['contact:phone']), website: webUrl(t.website ?? t['contact:website']),
  }
}

const QUERY = `[out:json][timeout:50][bbox:${BBOX}];
(
  nwr[name][amenity~"^(${Object.keys(AMENITY).join('|')})$"];
  nwr[name][shop];
  nwr[name][tourism~"^(${Object.keys(TOURISM).join('|')})$"];
  nwr[name][craft=winery];
  nwr[name][natural=beach](${COAST});
  nwr[name][leisure=beach_resort](${COAST});
  nwr[name][leisure~"^(park|nature_reserve|fitness_centre|sports_centre)$"];
);
out center tags;`

async function askOverpass(): Promise<OsmPlaceRow[]> {
  const res = await fetch(SERVER, {
    method: 'POST',
    headers: { Accept: 'application/json', 'User-Agent': 'city-directory-sync/1.0' },
    body: new URLSearchParams({ data: QUERY }),
    cache: 'no-store',
    signal: AbortSignal.timeout(45_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = (await res.json()) as { elements?: OsmElement[]; remark?: string }
  if (json.remark) throw new Error(json.remark) // Overpass reports timeouts here with HTTP 200
  const rows = (json.elements ?? []).map(toPlace).filter(r => r !== null)
  if (rows.length === 0) throw new Error('empty answer')
  return rows
}

/** Tries three times (the public server is often busy). Throws if none works, so a bad day never empties the directory. */
export async function fetchOsmPlaces(): Promise<OsmPlaceRow[]> {
  for (const wait of RETRY_WAIT_MS) {
    try {
      return await askOverpass()
    } catch (e) {
      console.warn('[osm] retrying:', e instanceof Error ? e.message : e)
      await new Promise(done => setTimeout(done, wait))
    }
  }
  return askOverpass()
}

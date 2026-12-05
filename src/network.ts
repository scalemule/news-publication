import { decorateNetworkUrl } from "./cookies";

export interface EditorialPrinciple {
  id: string;
  number: number;
  title: string;
  summary: string;
  guidelines: readonly string[];
}

/**
 * Six core principles that guide Bay Area News Network journalism,
 * product development, and community initiatives.
 */
export const EDITORIAL_PRINCIPLES: readonly EditorialPrinciple[] = [
  {
    id: "independent-trustworthy-journalism",
    number: 1,
    title: "Independent, Trustworthy Local Journalism",
    summary:
      "Our first responsibility is to provide accurate, useful, and independent local information.",
    guidelines: [
      "Verify information before publication.",
      "Attribute reporting to credible sources.",
      "Clearly distinguish original reporting from aggregation.",
      "Correct mistakes promptly and transparently.",
      "Maintain editorial independence from advertisers, sponsors, political organizations, and public officials.",
      "Avoid sensationalism, manufactured outrage, and misleading headlines.",
      "Provide appropriate context rather than simply repeating announcements.",
    ],
  },
  {
    id: "people-communities-first",
    number: 2,
    title: "People and Communities First",
    summary:
      "Local journalism should be about more than institutions, government meetings, and press releases. We tell stories about the people who make communities interesting.",
    guidelines: [
      "Spotlight local residents doing extraordinary things.",
      "Highlight teachers, students, and educational achievements.",
      "Feature volunteers and nonprofit organizations.",
      "Cover neighborhood initiatives and community milestones.",
      "Recognize local artists, musicians, and creators.",
      "Support small businesses and entrepreneurs.",
      "Preserve local history and living traditions.",
    ],
  },
  {
    id: "connection-belonging",
    number: 3,
    title: "Connection and Belonging",
    summary:
      "Our publications help residents feel connected to their communities and cultivate a stronger sense of local belonging.",
    guidelines: [
      "Help residents discover what is happening around them.",
      "Spotlight who is contributing to their neighborhoods.",
      "Highlight which organizations are making a difference.",
      "Show where residents can participate and engage.",
      "Celebrate what makes each community distinctive.",
      "Build useful community experiences rather than attention-maximizing feeds.",
    ],
  },
  {
    id: "constructive-participation",
    number: 4,
    title: "Constructive Community Participation",
    summary:
      "Readers have structured, respectful, and purposeful opportunities to contribute to their communities through our platform.",
    guidelines: [
      "Submit story ideas and news tips directly to the newsroom.",
      "Share verified community photographs and visual stories.",
      "Recommend local events and gatherings.",
      "Contribute to seasonal community guides and neighborhood maps.",
      "Recognize community volunteers and local achievers.",
      "Suggest neighborhood improvements and share local knowledge.",
      "Participate in carefully moderated civic discussions.",
    ],
  },
  {
    id: "accountability-constructive-journalism",
    number: 5,
    title: "Accountability and Constructive Journalism",
    summary:
      "Communities benefit from understanding both their successes and their challenges. We report thoroughly, fairly, and responsibly without manufacturing conflict.",
    guidelines: [
      "Explain how local decisions affect residents.",
      "Investigate matters of public interest.",
      "Hold institutions and elected leaders accountable.",
      "Provide useful context and historical depth.",
      "Explore credible solutions where appropriate.",
      "Give relevant stakeholders opportunities to respond.",
      "Help readers understand how to participate in civic life.",
    ],
  },
  {
    id: "sustainable-respectful-media",
    number: 6,
    title: "Sustainable, Respectful Local Media",
    summary:
      "We are developing a sustainable model for high-quality local journalism that respects readers and prioritizes trust over short-term traffic.",
    guidelines: [
      "Avoid intrusive advertising and clickbait distractions.",
      "Avoid deceptive engagement tactics or endless outrage feeds.",
      "Clearly identify sponsored content and commercial relationships.",
      "Maintain a meaningful separation between advertising and editorial decisions.",
      "Build long-term relationships with local businesses and community organizations.",
      "Prioritize reader trust over short-term page views.",
      "Design fast, accessible, readable websites.",
      "Avoid low-quality syndication and tracking-heavy ad networks.",
    ],
  },
] as const;

export interface NetworkParent {
  name: string;
  url: string;
  brandSlogan: string;
  tagline: string;
  mission: string;
  extendedMission: string;
  publicationSlogan: string;
  description: string;
  principles: readonly EditorialPrinciple[];
}

/**
 * The institutional parent news organization behind all member publications.
 */
export const NETWORK_PARENT: NetworkParent = {
  name: "Bay Area News Network",
  url: "https://bayareanewsnetwork.com",
  brandSlogan: "Bringing communities closer.",
  tagline: "Bringing communities closer.",
  mission:
    "To strengthen local communities through independent journalism, meaningful connections, and opportunities for residents to participate in the places they call home.",
  extendedMission:
    "We believe communities thrive when people are informed, connected, and engaged. Our publications bring neighbors closer by sharing the stories that matter, celebrating local life, holding institutions accountable, and giving residents a voice in their community’s future. Through independent local journalism and community participation, we aim to help people better understand, appreciate, and shape the places they call home.",
  publicationSlogan: "Local stories. Stronger communities.",
  description:
    "An institutional network of independent local publications that use journalism, technology, and community participation to strengthen the places they serve.",
  principles: EDITORIAL_PRINCIPLES,
} as const;

export interface PublicationNetworkItem {
  slug: string;
  name: string;
  url: string;
  area: string;
  description: string;
  slogan?: string;
  aboutIntro?: string;
  listed?: boolean;
  /**
   * `local` (default) papers cover towns; a `topical` publication covers a
   * subject for the whole network (Lazy Tensor: AI & technology). Topical
   * titles sit in the network bar but not among the community papers.
   */
  kind?: "local" | "topical";
  /** Short subject line shown beside the name in directories, e.g. "AI & Technology". */
  focus?: string;
  /**
   * Approximate centre of the paper's coverage area. Network menus list the
   * nearest papers first. Papers without a centre (region-wide or topical
   * titles) follow the local papers in directory order.
   */
  center?: { lat: number; lng: number };
  /** Fixed place in every network menu, outside the nearest-first order. */
  menuPosition?: "first" | "last";
}

/**
 * Public directory of all ScaleMule local news publications in the Bay Area network.
 * Directory order: network-wide titles, then the central corridor from north
 * to south. Network menus use {@link publicationsByProximity} instead.
 */
export const localPublications: readonly PublicationNetworkItem[] = [
  {
    slug: "lazytensor",
    name: "Lazy Tensor",
    url: "https://lazytensor.com",
    area: "Silicon Valley · AI & Technology",
    focus: "AI & Technology",
    kind: "topical",
    menuPosition: "first",
    slogan: "Technology, Intelligence & Everything in Between.",
    description:
      "The network's technology publication: artificial intelligence, computing, science, startups and what technology means for the people and communities of Silicon Valley and the Bay Area.",
    aboutIntro:
      "Lazy Tensor is the Bay Area News Network's dedicated technology publication. We report on artificial intelligence, computing, science and the companies, researchers and founders of Silicon Valley, and we explain what those developments mean for readers' lives, work and communities. Our principle is simple: understand the technology, question the hype, explain what matters. Lazy Tensor also gathers the technology reporting of the network's local newsrooms in one place, always with credit to the paper that reported the story first.",
  },
  {
    slug: "bayareachronicle",
    name: "Bay Area Chronicle",
    url: "https://bayareachronicle.com",
    area: "San Francisco Bay Area",
    slogan: "Local stories. Stronger communities.",
    description:
      "Regional investigative reporting and in-depth policy analysis covering housing, transit, environmental resilience, and civic institutions across the nine-county Bay Area.",
    aboutIntro:
      "Bay Area Chronicle is an independent regional publication providing in-depth reporting and investigative journalism across the nine-county San Francisco Bay Area. While our sister publications focus on the immediate pulse of individual towns and valleys, Bay Area Chronicle investigates the broader challenges and systemic choices that span our region—from regional transit integration and housing affordability to climate resilience and major civic governance. We believe regional awareness complements local loyalty, equipping Bay Area residents with the deep context required to solve shared problems.",
  },
  {
    slug: "concordchronicle",
    name: "Concord Chronicle",
    url: "https://concordchronicle.com",
    area: "Concord & Clayton",
    center: { lat: 37.96, lng: -121.99 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent reporting on municipal governance, school districts, small business, and neighborhood culture in Concord and Clayton.",
    aboutIntro:
      "Concord Chronicle is an independent local publication dedicated to chronicling community life and civic affairs across Concord and Clayton. We report closely on city council deliberations, the Mt. Diablo Unified School District, the transformation of the former naval weapons station, and the vibrant small businesses that anchor Todos Santos Plaza and neighborhood shopping districts. By illuminating both local challenges and community milestones, we aim to provide reliable reporting that deepens resident participation and fosters a stronger civic community.",
  },
  {
    slug: "walnutcreektimes",
    name: "Walnut Creek Times",
    url: "https://walnutcreektimes.com",
    area: "Walnut Creek · Rossmoor · Saranap · Pleasant Hill",
    center: { lat: 37.92, lng: -122.06 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local journalism covering civic decisions, downtown commerce, neighborhood life, and community achievements across Walnut Creek, Rossmoor, Saranap, and Pleasant Hill.",
    aboutIntro:
      "Walnut Creek Times is an independent local publication dedicated to helping residents stay informed, connected, and engaged with the community they call home. We cover the people, places, decisions, and events that shape life across Walnut Creek, Rossmoor, Saranap, and Pleasant Hill. From downtown revitalization and neighborhood planning to open space stewardship, community celebrations, and the achievements of everyday residents, our goal is to provide trustworthy journalism that helps strengthen the connections between people and the places they live.",
  },
  {
    slug: "lamorindapost",
    name: "Lamorinda Post",
    url: "https://lamorindapost.com",
    area: "Orinda · Lafayette · Moraga",
    center: { lat: 37.88, lng: -122.12 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Community-rooted journalism for the three hillside towns of Lamorinda, covering local schools, civic leadership, wildfire preparedness, and neighborhood traditions.",
    aboutIntro:
      "Lamorinda Post is an independent local publication dedicated to the neighbors, families, and civic institutions of Orinda, Lafayette, and Moraga. Connected across rolling ridgelines and oak-studded canyons, our communities share exceptional schools, active civic traditions, and vital concerns including wildfire resilience, open space preservation, and sensible town planning. We provide thoughtful, verified reporting on the decisions and people shaping our three towns, helping neighbors stay informed and actively engaged in their community’s future.",
  },
  {
    slug: "alamoweekly",
    name: "Alamo Weekly",
    url: "https://alamoweekly.com",
    area: "Alamo & Round Hill",
    center: { lat: 37.85, lng: -122.03 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Hyperlocal news focused on the unincorporated enclave of Alamo, Round Hill, local schools, neighborhood preservation, and community organizations.",
    aboutIntro:
      "Alamo Weekly is an independent local publication committed to serving the unincorporated community of Alamo and the surrounding Round Hill neighborhoods. Nestled between Mount Diablo and the Las Trampas ridge, Alamo cherishes its semi-rural character, scenic trails, and close-knit neighborhood traditions. We follow county land-use planning, local school achievements, historic preservation, and community volunteer efforts, ensuring Alamo residents have a dedicated voice and a dependable source of local information.",
  },
  {
    slug: "danvilletimes",
    name: "Danville Times",
    url: "https://danvilletimes.com",
    area: "Danville & Blackhawk",
    center: { lat: 37.82, lng: -122.0 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Civic reporting, community events, local enterprise, youth sports, and cultural heritage for the Town of Danville and Blackhawk.",
    aboutIntro:
      "Danville Times is an independent local publication dedicated to reporting on the people, businesses, civic decisions, and community traditions of Danville and Blackhawk. From town council meetings and historic downtown preservation along Hartz Avenue to the bustling Iron Horse Trail, youth athletics, and Blackhawk community life, we chronicle the stories that matter to local families. Our mission is to deliver fair, accurate reporting that celebrates community achievement, holds local institutions accountable, and reinforces the bonds that unite our neighborhoods.",
  },
  {
    slug: "sanramontimes",
    name: "San Ramon Times",
    url: "https://sanramontimes.com",
    area: "San Ramon & Dougherty Valley",
    center: { lat: 37.77, lng: -121.95 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Daily reporting on municipal policy, City Center Bishop Ranch, San Ramon Valley schools, and the neighborhoods of Dougherty Valley.",
    aboutIntro:
      "San Ramon Times is an independent local publication focused on the rapidly evolving civic, commercial, and residential landscape of San Ramon. We cover the municipal governance that guides our growing city, innovations at Bishop Ranch and City Center, educational excellence in the San Ramon Valley Unified School District, and community life throughout Dougherty Valley. Through clear and constructive journalism, we help residents understand how local decisions affect their daily lives and provide opportunities to participate meaningfully in city affairs.",
  },
  {
    slug: "diablovalleynews",
    name: "Diablo Valley News",
    url: "https://diablovalleynews.com",
    area: "Concord · Walnut Creek · Pleasant Hill · Alamo · Danville · San Ramon",
    center: { lat: 37.87, lng: -122.02 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Regional perspectives on economic trends, transportation, environmental stewardship, and community life surrounding Mount Diablo.",
    aboutIntro:
      "Diablo Valley News is an independent local publication offering cross-community reporting for the towns and cities nestled in the shadow of Mount Diablo. From the I-680 and Route 24 commute corridors to regional parklands, Diablo Valley College initiatives, and valley-wide economic trends, we illuminate the connections between our neighboring communities. By bringing together reporting from across the valley, we help residents understand how shared regional developments influence their individual neighborhoods.",
  },
  {
    slug: "trivalleyweekly",
    name: "Tri-Valley Weekly",
    url: "https://trivalleyweekly.com",
    area: "Dublin · Pleasanton · Livermore",
    center: { lat: 37.68, lng: -121.86 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Comprehensive reporting across the innovation and wine corridor of Dublin, Pleasanton, and Livermore, connecting civic developments, local research, and regional culture.",
    aboutIntro:
      "Tri-Valley Weekly is an independent local publication dedicated to connecting the dynamic communities of Dublin, Pleasanton, and Livermore. Spanning one of Northern California's premier corridors for technological research, historic downtown heritage, and historic viticulture, the Tri-Valley balances rapid civic growth with cherished local traditions. We report across city lines on transportation, regional commerce, school governance, environmental stewardship, and community culture, giving residents the comprehensive context needed to navigate and shape their shared valley.",
  },
  {
    slug: "eastbaypost",
    name: "East Bay Post",
    url: "https://eastbaypost.com",
    area: "The East Bay",
    center: { lat: 37.8, lng: -122.27 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Connecting the diverse neighborhoods, public policy, shoreline communities, and independent businesses across the East Bay.",
    aboutIntro:
      "East Bay Post is an independent regional publication devoted to exploring the diverse neighborhoods, public policies, and cultural vitality of the East Bay. From waterfront revitalization and transit infrastructure to local arts, community advocacy, and neighborhood commerce across Alameda and Contra Costa counties, we investigate the forces shaping our interconnected urban and suburban communities. We provide rigorous, constructive reporting that bridges community divides and empowers residents to advocate for resilient, inclusive neighborhoods.",
  },
  {
    slug: "napagate",
    name: "Napa Gate",
    url: "https://napagate.com",
    area: "Napa Valley",
    center: { lat: 38.3, lng: -122.29 },
    menuPosition: "last",
    slogan: "Local stories. Stronger communities.",
    description:
      "Bespoke local reporting for the people, agriculture, culinary culture, riverfront, and civic institutions of the Napa Valley.",
    aboutIntro:
      "Napa Gate is an independent local publication devoted to the distinctive communities, agricultural heritage, and civic life of the Napa Valley. From municipal decisions in the City of Napa to vineyard stewardship, hospitality labor, wildfire defense, and cultural events throughout Yountville, St. Helena, and Calistoga, we tell the stories of the people who live and work here year-round. We deliver nuanced, independent journalism that respects the valley’s unique identity while examining the economic and environmental choices that will define its future.",
  },
  {
    slug: "sfwall",
    name: "SF Wall",
    url: "https://sfwall.com",
    area: "San Francisco",
    center: { lat: 37.76, lng: -122.44 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news connecting the neighborhoods, people, civic life, and small businesses of San Francisco.",
    aboutIntro:
      "SF Wall is an independent local publication devoted to the distinct neighborhoods, civic life, and small businesses of San Francisco. From the Mission, Castro, and Noe Valley to the Sunset, Richmond, North Beach, Chinatown, SoMa, and Bayview, we report on neighborhood planning, City Hall decisions, transit, parks, and the residents and merchants who shape block-by-block life across the city. We provide clear, constructive journalism that helps San Franciscans stay informed, connected, and engaged in the neighborhoods they call home.",
  },
  {
    slug: "sanjosewall",
    name: "San Jose Wall",
    url: "https://sanjosewall.com",
    area: "San Jose",
    center: { lat: 37.34, lng: -121.89 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news connecting the neighborhoods, people, civic life, and small businesses of San Jose.",
    aboutIntro:
      "San Jose Wall is an independent local publication devoted to the distinct neighborhoods, civic life, and small businesses of San Jose. From Downtown San Jose, Willow Glen, the Rose Garden, and Japantown to Santana Row, Almaden Valley, Cambrian, Evergreen, Silver Creek, and Berryessa, we report on neighborhood planning, City Hall decisions, transit, parks, and the residents and merchants who shape block-by-block life across the South Bay. We provide clear, constructive journalism that helps San Jose residents stay informed, connected, and engaged in the neighborhoods they call home.",
  },
  {
    slug: "halfmoonbaynews",
    name: "Half Moon Bay News",
    url: "https://halfmoonbaynews.com",
    area: "Half Moon Bay & San Mateo Coast",
    center: { lat: 37.46, lng: -122.43 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering civic life, coastal resilience, harbor communities, farms, and small businesses across Half Moon Bay and the San Mateo County Coastside.",
    aboutIntro:
      "Half Moon Bay News is an independent local publication devoted to the coastal towns, harbors, farms, and neighborhoods of the San Mateo County Coastside. From historic Main Street in Half Moon Bay and the working waterfront of Pillar Point Harbor and Princeton-by-the-Sea to El Granada, Miramar, Moss Beach, Montara, San Gregorio, and Pescadero, we report on municipal decisions, coastal stewardship, schools, Highway 1 and Route 92 infrastructure, and the residents, fishermen, farmers, and small businesses who shape life along the coast. We provide clear, constructive journalism that helps Coastside neighbors stay informed, connected, and engaged in the communities they call home.",
  },
  {
    slug: "blackhawkweekly",
    name: "Blackhawk Weekly",
    url: "https://blackhawkweekly.com",
    area: "Blackhawk · Diablo · Camino Tassajara",
    center: { lat: 37.82, lng: -121.91 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent hyperlocal news covering Blackhawk, Diablo, Camino Tassajara, local schools, Blackhawk Plaza businesses, and Mount Diablo foothills community life.",
    aboutIntro:
      "Blackhawk Weekly is an independent local publication devoted to the neighborhoods, families, schools, and businesses of Blackhawk, Diablo, and the Camino Tassajara corridor at the foot of Mount Diablo. From Blackhawk Plaza, the Blackhawk Museum, and Tassajara Valley open space to San Ramon Valley Unified schools, county land-use decisions, wildfire readiness, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Blackhawk residents informed and connected.",
  },
  {
    slug: "moragaweekly",
    name: "Moraga Weekly",
    url: "https://moragaweekly.com",
    area: "Moraga · Rheem Valley · Canyon",
    center: { lat: 37.84, lng: -122.13 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent hyperlocal news covering Moraga, Rheem Valley, Campolindo, Saint Mary's College, Canyon, local schools, and town civic life.",
    aboutIntro:
      "Moraga Weekly is an independent local publication devoted to the neighborhoods, schools, businesses, and civic life of the Town of Moraga and nearby Canyon. From Moraga Town Council decisions, Moraga Commons, and Rheem Valley shopping centers to Saint Mary's College, Campolindo High School, wildfire preparedness, and open-space trails, we deliver clear, neighborly journalism that keeps Moraga residents informed and connected.",
  },
  {
    slug: "alamedaweekly",
    name: "Alameda Weekly",
    url: "https://alamedaweekly.com",
    area: "Alameda · Bay Farm Island",
    center: { lat: 37.77, lng: -122.24 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Alameda, Bay Farm Island, Park Street and Webster Street businesses, Alameda Point, schools, shoreline parks, and island civic life.",
    aboutIntro:
      "Alameda Weekly is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the Island of Alameda and Bay Farm Island. From City Council decisions, Alameda Unified schools, and the transformation of Alameda Point to Park Street and Webster Street merchants, ferry transit, Crown Memorial State Beach, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Alameda residents informed and connected.",
  },
  {
    slug: "fremontdaily",
    name: "Fremont Daily",
    url: "https://fremontdaily.com",
    area: "Fremont · Niles · Mission San Jose · Warm Springs",
    center: { lat: 37.55, lng: -121.99 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Fremont, Niles, Mission San Jose, Warm Springs, Irvington, Centerville, Ardenwood, local schools, businesses, and city civic life.",
    aboutIntro:
      "Fremont Daily is an independent local publication devoted to the neighborhoods, schools, businesses, and civic life of the City of Fremont. From City Council decisions, Fremont Unified schools, and Warm Springs innovation to historic Niles, Mission San Jose, Irvington, Centerville, Lake Elizabeth, and Mission Peak, we deliver clear, neighborly journalism that keeps Fremont residents informed and connected.",
  },
  {
    slug: "mountainviewtribune",
    name: "Mountain View Tribune",
    url: "https://mountainviewtribune.com",
    area: "Mountain View · Castro Street · North Bayshore",
    center: { lat: 37.39, lng: -122.08 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Mountain View, Castro Street, North Bayshore, Shoreline, Cuesta Park, Whisman, local schools, businesses, and city civic life.",
    aboutIntro:
      "Mountain View Tribune is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the City of Mountain View. From City Council decisions, Mountain View Whisman and MVLA schools, and North Bayshore redevelopment to Castro Street dining, Shoreline at Mountain View, Stevens Creek Trail, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Mountain View residents informed and connected.",
  },
  {
    slug: "paloaltowire",
    name: "Palo Alto Wire",
    url: "https://paloaltowire.com",
    area: "Palo Alto · University Ave · California Ave",
    center: { lat: 37.44, lng: -122.14 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Palo Alto, University Avenue, Professorville, California Avenue, Midtown, Barron Park, PAUSD schools, local businesses, and Mid-Peninsula civic life.",
    aboutIntro:
      "Palo Alto Wire is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the City of Palo Alto. From City Council decisions, Palo Alto Unified schools, and Caltrain corridor planning to University Avenue, California Avenue, Professorville, Midtown, Barron Park, and the Baylands and Foothills preserves, we deliver clear, neighborly journalism that keeps Palo Alto residents informed and connected.",
  },
  {
    slug: "redwoodcitypost",
    name: "Redwood City Post",
    url: "https://redwoodcitypost.com",
    area: "Redwood City · Courthouse Square · Redwood Shores",
    center: { lat: 37.49, lng: -122.23 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Redwood City, Courthouse Square, Redwood Shores, Emerald Hills, Woodside Plaza, Mount Carmel, Port of Redwood City, local schools, and San Mateo County civic life.",
    aboutIntro:
      "Redwood City Post is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of Redwood City. From City Council and San Mateo County decisions, Redwood City and Sequoia Union schools, and Port of Redwood City updates to Courthouse Square, Redwood Shores, Emerald Hills, Mount Carmel, and Bair Island, we deliver clear, neighborly journalism that keeps Redwood City residents informed and connected.",
  },
  {
    slug: "sunnyvaletribune",
    name: "Sunnyvale Tribune",
    url: "https://sunnyvaletribune.com",
    area: "Sunnyvale · Murphy Avenue · Heritage District",
    center: { lat: 37.37, lng: -122.04 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Sunnyvale, Historic Murphy Avenue, Heritage District, Lakewood, Ponderosa, Cherry Chase, Moffett Park, local schools, businesses, and Silicon Valley civic life.",
    aboutIntro:
      "Sunnyvale Tribune is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the City of Sunnyvale. From City Council decisions, Sunnyvale, Cupertino Union, and Fremont Union schools, and Moffett Park transformation to Historic Murphy Avenue, Baylands Park, Ortega Park, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Sunnyvale residents informed and connected.",
  },
  {
    slug: "menloparkwire",
    name: "Menlo Park Wire",
    url: "https://menloparkwire.com",
    area: "Menlo Park · Santa Cruz Ave · Belle Haven",
    center: { lat: 37.45, lng: -122.18 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Menlo Park, Santa Cruz Avenue, Allied Arts, Sharon Heights, The Willows, Belle Haven, local schools, businesses, and Mid-Peninsula civic life.",
    aboutIntro:
      "Menlo Park Wire is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the City of Menlo Park. From City Council decisions, Menlo Park City and Ravenswood schools, and Belle Haven Community Campus programs to Santa Cruz Avenue dining, Allied Arts Guild, Bedwell Bayfront Park, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Menlo Park residents informed and connected.",
  },
  {
    slug: "fresnogate",
    name: "Fresno Gate",
    url: "https://fresnogate.com",
    area: "Fresno · Tower District · Clovis",
    center: { lat: 36.75, lng: -119.77 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Fresno, Tower District, Woodward Park, Fig Garden, Sunnyside, River Park, Clovis, Sanger, local schools, businesses, and Fresno County civic life.",
    aboutIntro:
      "Fresno Gate is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of Fresno and Fresno County. From City Council and county decisions, Fresno Unified and Clovis Unified schools, and water and agriculture reporting to Tower District arts, Woodward Park, Fig Garden, Downtown Fresno, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Fresno-area residents informed and connected.",
  },
  {
    slug: "athertonnews",
    name: "Atherton News",
    url: "https://athertonnews.com",
    area: "Atherton · Lindenwood · West Atherton",
    center: { lat: 37.46, lng: -122.20 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering the Town of Atherton, Lindenwood, West Atherton, Lloyden Park, Holbrook-Palmer Park, local schools, real estate, and Mid-Peninsula civic life.",
    aboutIntro:
      "Atherton News is an independent local publication devoted to the neighborhoods, schools, public spaces, and civic life of the Town of Atherton. From Town Council decisions, Menlo Park City, Las Lomitas, and Sequoia Union schools, and public works to Holbrook-Palmer Park, Atherton Civic Center and Library, Lindenwood, West Atherton, and Mid-Peninsula traditions, we deliver clear, neighborly journalism that keeps Atherton residents informed and connected.",
  },
  {
    slug: "morganhillpost",
    name: "Morgan Hill Post",
    url: "https://morganhillpost.com",
    area: "Morgan Hill · San Martin · South County",
    center: { lat: 37.13, lng: -121.65 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Morgan Hill, Downtown Monterey Road, Jackson Oaks, Paradise Valley, Holiday Lake Estates, San Martin, Gilroy, local schools, wineries, and South Santa Clara County civic life.",
    aboutIntro:
      "Morgan Hill Post is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of Morgan Hill and South Santa Clara County. From City Council decisions, Morgan Hill Unified schools, and Anderson Dam and water infrastructure to Downtown Monterey Road dining, El Toro Peak trails, Santa Clara Valley wineries, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Morgan Hill residents informed and connected.",
  },
  {
    slug: "berkeleychronicle",
    name: "Berkeley Chronicle",
    url: "https://berkeleychronicle.com",
    area: "Berkeley · Elmwood · North Shattuck",
    center: { lat: 37.87, lng: -122.27 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Berkeley, Elmwood, North Shattuck, Fourth Street, Telegraph, Berkeley Hills, Albany, Emeryville, local schools, arts, and North Alameda County civic life.",
    aboutIntro:
      "Berkeley Chronicle is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the City of Berkeley. From City Council decisions, Berkeley Unified schools, and UC Berkeley town-gown reporting to North Shattuck, Elmwood, Fourth Street, Tilden Regional Park, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Berkeley residents informed and connected.",
  },
  {
    slug: "oaklandvoice",
    name: "Oakland Voice",
    url: "https://oaklandvoice.com",
    area: "Oakland · Temescal · Rockridge · Lake Merritt",
    center: { lat: 37.81, lng: -122.27 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Oakland, Temescal, Rockridge, Lake Merritt, Piedmont Avenue, Jack London Square, Fruitvale, Montclair, Grand Lake, Piedmont, Emeryville, local schools, and Alameda County civic life.",
    aboutIntro:
      "Oakland Voice is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of the City of Oakland. From City Council decisions, Oakland Unified schools, and Port of Oakland and transit reporting to Lake Merritt, Temescal, Rockridge, Jack London Square, Fruitvale, Montclair, and neighborhood traditions, we deliver clear, neighborly journalism that keeps Oakland residents informed and connected.",
  },
  {
    slug: "sausalitoweekly",
    name: "Sausalito Weekly",
    url: "https://sausalitoweekly.com",
    area: "Sausalito · Marin City · Southern Marin",
    center: { lat: 37.86, lng: -122.49 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Sausalito, Bridgeway, Caledonia Street, Old Town, Hurricane Gulch, Marinship, the Floating Homes waterfront, Marin City, Mill Valley, and Southern Marin civic life.",
    aboutIntro:
      "Sausalito Weekly is an independent local publication devoted to the neighborhoods, schools, waterfront businesses, and civic life of Sausalito and Southern Marin. From City Council decisions, Sausalito Marin City schools, and ferry and Richardson Bay waterfront stewardship to Bridgeway, Caledonia Street, Marinship studios, the Floating Homes community, and Marin Headlands trails, we deliver clear, neighborly journalism that keeps Sausalito residents informed and connected.",
  },
  {
    slug: "millvalleyweekly",
    name: "Mill Valley Weekly",
    url: "https://millvalleyweekly.com",
    area: "Mill Valley · Homestead Valley · Tam Valley",
    center: { lat: 37.91, lng: -122.55 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Mill Valley, Depot Plaza, Sycamore Park, Blithedale Canyon, Homestead Valley, Tamalpais Valley, Tam Junction, Strawberry, Corte Madera, Mount Tamalpais, and Southern Marin civic life.",
    aboutIntro:
      "Mill Valley Weekly is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of Mill Valley and Southern Marin. From City Council decisions, Mill Valley and Tamalpais Union schools, and wildfire resilience to Old Mill Park, Depot Plaza, Sweetwater Music Hall, the Mill Valley Film Festival, and Mount Tamalpais trails, we deliver clear, neighborly journalism that keeps Mill Valley residents informed and connected.",
  },
  {
    slug: "larkspurnews",
    name: "Larkspur News",
    url: "https://larkspurnews.com",
    area: "Larkspur · Greenbrae · Kentfield",
    center: { lat: 37.94, lng: -122.53 },
    slogan: "Local stories. Stronger communities.",
    description:
      "Independent local news covering Larkspur, Magnolia Avenue, Baltimore Canyon, Greenbrae, Bon Air, Larkspur Landing, Kentfield, Corte Madera, local schools, ferry and SMART transit, and Central Marin civic life.",
    aboutIntro:
      "Larkspur News is an independent local publication devoted to the neighborhoods, schools, small businesses, and civic life of Larkspur and Central Marin. From City Council decisions, Larkspur-Corte Madera and Tamalpais Union schools, and Golden Gate Ferry and SMART transit to historic Magnolia Avenue, Baltimore Canyon redwoods, Greenbrae, Kentfield, and Marin Country Mart, we deliver clear, neighborly journalism that keeps Larkspur residents informed and connected.",
  },
] as const;

export const listedPublications: readonly PublicationNetworkItem[] = localPublications.filter(
  (publication) => !("listed" in publication) || publication.listed,
);

export const communityPublications: readonly PublicationNetworkItem[] = listedPublications.filter(
  (publication) => publication.slug !== "bayareachronicle" && publication.kind !== "topical",
);

/** Subject publications that serve the whole network (currently Lazy Tensor). */
export const topicalPublications: readonly PublicationNetworkItem[] = listedPublications.filter(
  (publication) => publication.kind === "topical",
);

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return 6371 * Math.hypot(x, y);
}

/**
 * Listed publications for one paper's network menu: titles pinned first (Lazy
 * Tensor), then the current paper, the other local papers nearest first,
 * region-wide titles in directory order, and titles pinned last (Napa Gate).
 * The order depends only on `currentSlug`, so every reader of a paper receives
 * the same markup and cached pages stay shared.
 */
export function publicationsByProximity(currentSlug: string): readonly PublicationNetworkItem[] {
  const first = listedPublications.filter((p) => p.menuPosition === "first");
  const last = listedPublications.filter((p) => p.menuPosition === "last" && p.slug !== currentSlug);
  const current = listedPublications.find((p) => p.slug === currentSlug && p.menuPosition !== "first");
  const rest = listedPublications.filter((p) => !p.menuPosition && p.slug !== currentSlug);
  const origin = current?.center;
  const located = rest.filter((p) => p.center);
  if (origin) {
    // Array.prototype.sort is stable, so equal distances keep directory order.
    located.sort((a, b) => distanceKm(origin, a.center!) - distanceKm(origin, b.center!));
  }
  return [...first, ...(current ? [current] : []), ...located, ...rest.filter((p) => !p.center), ...last];
}

/** Find a publication in the network by its slug. */
export function findPublicationBySlug(slug: string): PublicationNetworkItem | undefined {
  return localPublications.find((p) => p.slug === slug);
}

/** Find a publication in the network by its hostname or full origin URL. */
export function findPublicationByHost(host: string): PublicationNetworkItem | undefined {
  const cleanHost = host.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
  return localPublications.find((p) => {
    const pubHost = p.url.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
    return pubHost === cleanHost || cleanHost.startsWith(`${p.slug}.`);
  });
}

/** Get decorated URL for cross-domain navigation within the network with consent transfer. */
export function getNetworkPublicationUrl(slug: string): string | null {
  const pub = findPublicationBySlug(slug);
  if (!pub) return null;
  return decorateNetworkUrl(pub.url + "/");
}

/**
 * The fixed destination route for a publication in this reviewed network list.
 * Sites only use it when their handoff switch is enabled after every destination
 * has deployed the route. No identity or caller-selected return URL is carried.
 */
export function getNetworkReaderHandoffUrl(slug: string): string | null {
  const publication = findPublicationBySlug(slug);
  return publication ? `${publication.url}/api/news/network-handoff` : null;
}

const NETWORK_HOSTNAMES = new Set(
  localPublications.map((p) => {
    try {
      return new URL(p.url).hostname.replace(/^www\./, "").toLowerCase();
    } catch {
      return `${p.slug}.com`;
    }
  })
);

/** Check whether a given hostname belongs to any publication in the ScaleMule news network. */
export function isNetworkHostname(hostname: string): boolean {
  if (!hostname) return false;
  const clean = hostname.replace(/^www\./, "").toLowerCase();
  return (
    clean === "bayareanewsnetwork.com" ||
    clean.endsWith(".bayareanewsnetwork.com") ||
    NETWORK_HOSTNAMES.has(clean) ||
    clean.endsWith(".bayareachronicle.com") ||
    clean.endsWith(".napsite.com") ||
    clean.endsWith(".site.scalemule.com")
  );
}

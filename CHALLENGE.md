# Hack the Map: Arrels Fundació Challenge, the street guide

> A one-day charity hackathon run by **Arrels Fundació**, the **Python Barcelona** community and **Capitole**.
> Slogan: `#ningúdormintalcarrer` / `#nadiedurmiendoenlacalle` ("nobody sleeping on the street")

Sources:
- `EN Hack-the-Map_Arrels-Challenge_Street-Guide_EN.pdf`: the challenge brief in English.
- `HTM_Guia_Completa_Impresion_con_jornada_1.pdf`: the same brief in Spanish, plus the day's schedule.
- The current digital guide: https://www.arrelsfundacio.org/es/guia-practica/

---

## 1. Context

- Since 1987, Arrels has supported people in Barcelona who live, or have lived, on the street.
- For the past 7 years it has published the practical guide **"(Sobre)vivir en la calle en Barcelona"** (Surviving on the Street in Barcelona).
- The latest edition covers **40 public and private resources** offering **76 basic services**.
- In 2025, Arrels used the guide to advise **1,101 people** who were sleeping rough.
- **Key feature to preserve:** every resource in the guide is **direct-access**. People can use it without a referral from a social worker. Some resources still have **access conditions**, so accuracy matters a lot.

### Current formats
| Format | Content | Language | Problem |
|---|---|---|---|
| **Print** | A map of Barcelona with the most essential resources, printed once a year | Spanish | Goes out of date within months |
| **Digital** (WordPress) | More resources and more detail | Catalan and Spanish | No interactive map and no filters |

### Current update process (all manual)
1. Arrels volunteers or staff **phone** each resource and enter the answers into a **Jotform** form, which produces an **Excel** file. The form is also emailed to organisations. Form: https://form.jotform.com/213323119446349
2. **Two Arrels professionals review** the Excel file and call organisations again when something is contradictory, missing or changed.
3. They **group** the information into thematic blocks (hygiene, food, luggage storage, social services…) and decide what goes in print and what only goes online.
4. They copy it **by hand into Word**, send it for layout and print it.
5. They type it **by hand into WordPress**.

Why not use Google or the organisations' websites? Public sources don't say which services are direct-access, or what the access conditions are.

---

## 2. The challenge

> From a **single source of truth**, keep the digital guide up to date and **automatically generate printable guides tailored to each person's needs**.

There are three connected blocks. They don't have to be three separate tools.

### Block 1: Back office (information management)
Replaces Jotform and Excel.
- **Centralised database** of resources and their services.
  - Create, view and edit resource records.
  - **One resource can have several services**, each with its own hours and access conditions.
  - Separate **internal-only** fields from **public** fields.
  - **Activate or deactivate** resources and services without deleting them.
- **Two ways to enter data:**
  - Arrels staff edit directly in the back office.
  - External organisations submit or update their data through a **form at a shareable URL**. The form doesn't have to be public.
- **Workflow:** draft → pending review → reviewed or edited by Arrels → validated → published.
  - Only validated data is ever public.
  - **Pending changes must not replace the published version.**

### Block 2: Front office (digital guide)
- **Interactive map of Barcelona.** Clicking a resource opens its details. There is also a **list view**.
- **Filters:** by **service type** (showers, food, luggage storage…), by **district**, or both.
  - ⚠️ The **Social Services** block is **always visible**, whatever filters are selected.
- **Resource sheet fields:**
  - name
  - address and map location
  - contact details
  - services
  - **days and hours for each service**
  - access conditions and notes
  - Google Maps link
  - **services adapted for women**
  - **whether pets are allowed**
- **Download button**, with no login, for the whole guide or for the filtered selection.
- It can be an external app with its **own URL**, as long as it can be **embedded in or linked from** the Arrels WordPress site. https://www.arrelsfundacio.org/guia-practica/ could be the landing page.

### Block 3: Print guide generation (the core of "printable interactive map")
- Generate a **PDF** of the full guide or a **personalised** one based on the filters.
- It must include:
  - what's needed to find each resource: address, hours, services, access conditions
  - a **clear, legible map** of the selected resources
  - the **Social Services block, always**
  - the **generation date**
- It must be generated from the currently published data, with **no manual steps**.
- Example use case: a person at the Arrels open centre needs a **shower** and **luggage storage** in the districts they move around. Staff select those two service types and districts, then print a personalised sheet.

### End-to-end demo expected at the end of the day
1. Enter or update a resource, from the back office or the external form.
2. Arrels reviews and validates it.
3. It is published in the digital guide.
4. Find it on the map and view its services.
5. Filter by a person's needs.
6. **Download a printable document** with the selection.

The jury will especially value connecting all three blocks, even with only a few resources. Teams should also explain how the solution could **evolve**, what it would **cost** to launch and what it would take to **maintain**.

---

## 3. Nice-to-haves (stretch goals)

**Back office**
- A "last reviewed" date, with alerts for stale records
- Version history for each record
- Organisations can review their existing data instead of filling in the whole form again
- Automatic flags for incomplete fields, inconsistencies and duplicates
- Statistics: geographic distribution, service types, services for women…
- Export to Excel or CSV

**Front office**
- Search by name or keyword
- Filters for services adapted to women and for pets allowed
- **Open now / closed**, based on hours and exceptions
- Directions from a given location
- Share a selection via a link
- **Works offline or with a poor connection**

**Print**
- A choice of print formats, and short or extended versions
- Pick individual resources by hand
- A **QR code** linking to the live digital information

**Languages**
- More languages online and in print without multiplying the translation work, for example with machine or AI translation.
- Translations of critical fields (hours, conditions, requirements) must be **reliable**.

---

## 4. Cross-cutting requirements

- **Users:**
  - people living on the street, who often have no phone or internet and may not speak Catalan or Spanish
  - Arrels staff and volunteers, and other social organisations
  - the general public
  - the organisations listed in the guide
  - the Arrels staff who maintain the guide
- **Usability and accessibility:**
  - works on mobile, tablet and desktop
  - **no registration** to view or download
  - plain language, clear icons, large fonts and good contrast
  - **information never relies on colour alone**
- **Reliability:** automation must **never replace validation by Arrels**. Wrong data can send someone across the city for nothing.
- **Design:**
  - Arrels colours, typography and logo, plus the slogan
  - a clear map
  - **legible when printed in black and white**
  - usefulness comes before decoration
- **Sustainability:**
  - free, open-source or low-cost technology
  - easy for non-technical staff to maintain
  - data easy to export or migrate
  - good technical documentation
- **Privacy and security:**
  - collect no unnecessary personal data from visitors
  - back-office access only for authorised people

---

## 5. What's on the current website (`/es/guia-practica/`)

- Static WordPress page, available in Spanish, Catalan (`/guia-practica/`) and English (`/en/resource-guide/`).
- No map, no filters, no download and no open data.
- **Fixed blocks on the main page** (these are the "Social Services" that must always be shown):
  - **SIS – Servicio de Inserción Social** (Ajuntament de Barcelona): Passeig Pujades 29, Metro L1 Arc de Triomf. Mon–Fri 8–14h, plus Tue and Thu 16–19h.
  - **SAIER** (for immigrants, emigrants and refugees; aimed at non-EU nationals in Spain less than 2 years): c/ Tarragona 141, Metro L3 Tarragona. Mon–Fri 9–15h, probably by appointment.
  - **Winter night places** (December–March): ask in person on working days, 10–13h. There may be a waiting list.
  - **Arrels orientation office**: c/ Riereta 24, baixos, 08001 Barcelona, Metro L2/L3 Paral·lel. Daily 9–12h and 15:30–18:30h.
- **Fields currently used:**
  - *Dirección* (address)
  - *¿Cómo llegar?* (nearest metro line and station)
  - *Horario* (hours)
  - Conditions are written as free text.
  - Coordinates exist only inside Google Maps links.
- **11 category sub-pages.** These map to the **service types and filters**.

| Category | URL |
|---|---|
| Descansar (rest / sleep) | `/es/guia-practica/descansar/` |
| Alimentarte (food) | `/es/guia-practica/alimentarte/` |
| Higiene y salud (hygiene, showers) | `/es/guia-practica/higiene/` |
| Protege tus cosas (luggage storage) | `/es/guia-practica/protege-tus-cosas/` |
| Buscar trabajo (job search) | `/es/guia-practica/buscar-trabajo/` |
| Conoce tus derechos (rights) | `/es/guia-practica/tus-derechos/` |
| Recursos para mujeres (women) | `/es/guia-practica/recursos-mujeres/` |
| Animales de compañía (pets) | `/es/guia-practica/animales/` |
| Víctima de delito o agresión | `/es/guia-practica/agresiones/` |
| Si consumes drogas (drug use) | `/es/guia-practica/drogas/` |
| Atención sanitaria (healthcare) | `/es/guia-practica/atencion-sanitaria/` |

- Contact: info@arrelsfundacio.org · +34 934 412 990

---

## 6. Data inventory: what we have and what's missing

| Material | Status |
|---|---|
| Challenge brief (EN + ES) | ✅ the two PDFs listed under Sources |
| Arrels logo (black) | ✅ `Logo_Arrels_negre.png` |
| Capitole logo | ✅ `Outlook-yyqrj5az.png` |
| Digital guide (website) | ✅ **scraped**: 60 resources, 238 listings, geocoded and assigned to districts (`resources.csv`, `services.csv`, `guide.sqlite`, `resources.geojson`) |
| Jotform form (shows the current data model) | 🔗 https://form.jotform.com/213323119446349, not yet reviewed |
| **Excel export from the form** (the real resource data) | ✅ `BDD Recursos - Guia de carrer.xlsx` (⚠️ contains personal data and Jotform edit links, **do not commit**). Cleaned version without personal data: `excel_resources_all_years.csv` |
| **Printed street guide PDF** (current print layout) | ✅ `Guia de carrer_br.pdf` (scanned image, edición 2026). Transcribed to `print_guide_2026.csv`; comparison of website, print and Excel in `CONSISTENCY.md` |
| **Arrels visual identity guide** (colours, fonts) | ❌ **missing**: listed in the brief |
| Barcelona district boundaries (needed for the district filter) | ✅ `districts.geojson` (from Open Data BCN) |
| Inspiration | 🔗 Soliguía https://soliguia.cat/ca · Guía ON (Sant'Egidio) https://www.santegidio.org/downloads/Guia-ON-Barcelona-2026.pdf |

**Next steps for data collection**
1. Ask the Arrels mentors for the **Excel**, the **print PDF** and the **brand guide**.
2. Open the Jotform to get the field list, then draft the DB schema: `Resource 1–n Service`, with per-service hours, conditions, women-adapted and pets-allowed fields, plus district, lat/lon, public/internal flags, status and last-reviewed date.
3. ~~Scrape the 11 category pages as a fallback seed dataset~~ ✅ done
4. ~~Get the Barcelona district polygons~~ ✅ done: `districts.geojson`
5. Go through `REVIEW.md` and `CONSISTENCY.md` with the Arrels mentors: wrong Maps links, conflicting hours, duplicate addresses.

---

## 7. The day

| Time | |
|---|---|
| 09:30 | Welcome, check-in, breakfast |
| 10:00 | Welcome from Arrels, Python Barcelona and Capitole |
| 10:10 | Challenge presentation |
| 10:30 | Teams start working |
| 13:30 | Lunch |
| **16:45** | **Development ends**: save and prepare the demo |
| 17:10 | Project presentations to the jury |
| 18:15 | Jury deliberation |
| 18:30 | Winning project, closing, group photo |
| 19:00 | End |

- **Mentors:** 2 from Python Barcelona and 2 from Arrels.
- **Jury:** 1 each from Python Barcelona, Arrels and Capitole.
- Names and Wi-Fi details are in the Spanish PDF and are left out here on purpose.

# Hack the Map

A digital street guide for Arrels Fundació, built for the **Hack the Map** solidarity hackathon (Arrels Fundació, Python Barcelona and Capitole).

> **Status:** project setup only. The repository holds a clean Next.js scaffold; no features are built yet. This README describes what we are going to build.

## The challenge

Since 1987, Arrels Fundació has supported people who live or have lived on the streets of Barcelona. For seven years it has published the practical guide *Sobrevivir en la calle en Barcelona* (Surviving on the Street in Barcelona): 40 public and private resources offering 76 basic services such as showers, food, luggage storage and places to rest.

What makes the guide different is that every resource is **direct-access**: nobody needs a referral from a social worker to use it. Because some resources still have access conditions, the information must be accurate, verified and up to date. A wrong entry can send someone across the city for nothing.

Today the guide is updated by hand:

1. Staff and volunteers phone each resource and type the answers into a Jotform, which produces an Excel file.
2. Two Arrels professionals review the Excel file and call back when something is missing or contradictory.
3. The information is sorted into thematic blocks (hygiene, food, luggage storage, social services, and so on).
4. The print guide is copied by hand into a Word document, laid out and printed once a year, in Spanish.
5. The digital guide is typed by hand into WordPress, in Catalan and Spanish, with no map.

The problems this causes:

- Collecting, reviewing and publishing takes a lot of time.
- The same information is copied between several tools.
- The data is hard to keep current during the year.
- Print and web can disagree.
- A print guide cannot be tailored to one person's needs.
- The web guide has no map and no filters.

## What we are building

One tool where information is entered once, validated by Arrels, and then flows to both the digital guide and automatically generated printable guides.

It has three connected blocks.

### Block 1: Back office (information management)

Replaces the Jotform and the Excel file.

- Centralised database of resources and services.
- Create, view and edit resource records.
- One resource can offer several services, each with its own opening hours and access conditions.
- Internal-use information is kept separate from public information.
- Resources and services can be deactivated without deleting them.
- Two ways to enter information:
  - Arrels staff enter and edit directly in the back office.
  - External organisations submit or update their information through a form at a shareable URL. The form is not listed publicly.
- Submissions from both channels are managed in the same back office.
- Review workflow: draft, pending review, validated, published.
- Staff can review and edit information before validating it.
- Only information validated by Arrels can be public.
- Pending changes never replace information that is already published.
- Only authorised people can access the back office.

### Block 2: Digital guide (front office)

- Interactive map of Barcelona showing every resource.
- Resource information opens directly from the map.
- List view as an alternative to the map.
- Filters by type of service, by district, and by both combined.
- **The Social Services block is always visible, whatever filters are selected.**
- An information sheet per resource with:
  - name
  - address and location on the map
  - contact details
  - services offered
  - opening days and hours for each service
  - access conditions and other notes
  - link to its location on Google Maps
  - information about services adapted for women
  - whether pets are allowed
- A download button for the complete guide or for the current filtered selection.
- No registration needed to view or download.
- Available at its own URL, and able to be embedded in or linked from the Arrels website.

### Block 3: Print guide generation

- Generate and download a printable PDF of the complete guide.
- Generate a personalised PDF from the filters selected in the digital guide.
- Include what is needed to find each resource and know its opening hours, services and access conditions.
- Include a clear, legible map of the selected resources.
- Always include the Social Services block.
- Show the date the document was generated.
- Generate from the information published at that moment, with no manual work.
- Stay legible when printed in black and white.

## The flow the prototype must demonstrate

1. Enter or update a resource from the back office or from the external form.
2. Review and validate the information at Arrels.
3. Publish it in the digital guide.
4. Find the resource on the map and view its services.
5. Filter the information according to a person's needs.
6. Download a printable document with the selected information.

## Requirements that apply everywhere

**Usability and accessibility**

- Easy to use for people consulting the guide and for staff managing it.
- Works on mobile phones, tablets and computers.
- Plain language, clear icons, suitable font sizes and good contrast.
- Information never relies on colour alone.

**Design**

- Arrels corporate colours and typography.
- Arrels Fundació logo and the slogan #nadiedurmiendoenlacalle.
- Useful information comes before decoration.

**Reliability**

- Automation must never replace validation of the information by Arrels.

**Privacy and security**

- The guide stores information about resources and services, not about people living on the street.
- No unnecessary personal data is collected from people who consult the guide.

**Sustainability**

- Free, open-source or affordable technology.
- Arrels can run the tool day to day without specialist technical staff.
- Data is easy to recover, export or migrate.
- Technical documentation lets others continue the project.

## Additional features (after the MVP)

Not required for the MVP, but the design should leave room for them.

**Back office**

- A "last reviewed" date with alerts for resources that need updating.
- Version history for each record.
- A pre-filled form so organisations review the data already held instead of retyping it.
- Automatic flags for incomplete fields, inconsistencies and duplicates.
- Statistics on resources and services (geographic distribution, service types, services for women).
- Export to Excel or CSV.

**Digital guide**

- Search by name or keyword.
- Filters for services adapted for women and for places that allow pets.
- Open or closed status at the time of consultation.
- Directions to a resource.
- Share a selection of resources by link.
- Use with limited or no internet connection.

**Print**

- A choice of print formats, in short or extended versions.
- Selection of individual resources, beyond the filters.
- A QR code linking to the up-to-date digital information.

**Languages**

- More languages online and in print, possibly through machine translation. Critical information such as opening hours and access conditions must stay reliable.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) with React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Database | Neon (serverless Postgres) |
| Linting | ESLint |

Planned additions, installed during the build: Drizzle ORM, Zod, Leaflet with OpenStreetMap, `@react-pdf/renderer`, and email and password sign-in for staff.

## Project documents

| File | What it is |
| --- | --- |
| [PRD.md](PRD.md) | The spec: requirements, data model, interfaces, what is out of scope, acceptance criteria and the end-to-end check |
| [PLAN.md](PLAN.md) | Numbered implementation tasks by phase, with the files each one touches |
| [TASKS.md](TASKS.md) | Checklist to tick off during the build |
| [design-system/hack-the-map/MASTER.md](design-system/hack-the-map/MASTER.md) | Colours, typography, components and accessibility rules |
| [CLAUDE.md](CLAUDE.md) | Instructions Claude Code reads every session |
| [.claude/](.claude/) | Rules, review agents and skills for Claude Code |

## Getting started

Requirements: Node.js 20 or later, and npm.

```bash
git clone https://github.com/Muhammadazeem-eng/Hack-the-Map.git
cd Hack-the-Map
npm install
npm i -g neon@latest
neon login
neon link        # choose the team's Neon project
neon env pull    # writes the connection strings into .env.local
npm run dev
```

Then open http://localhost:3000. To confirm the database is reachable, open http://localhost:3000/api/health; it should return `{"ok":true,...}`.

`.env.local` is ignored by git; never commit real credentials. You need access to the team's Neon project before `neon link` will list it.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run the unit tests |
| `npm run db:push` | Apply the database schema to Neon |
| `npm run db:seed` | Load service types, the first staff account and demo resources |
| `npm run db:import-excel -- "file.xlsx"` | Load the Jotform Excel export into the review queue as pending entries |

## Project structure

```
src/app/        Next.js App Router pages and layouts
public/         Static assets
.env.example    Template for environment variables
```

## References

- Current digital guide: https://www.arrelsfundacio.org/es/guia-practica/
- Current collection form: https://form.jotform.com/213323119446349
- Inspiration: Soliguía, https://soliguia.cat/ca
- Inspiration: Guía ON by the Community of Sant'Egidio, https://www.santegidio.org/downloads/Guia-ON-Barcelona-2026.pdf

#ningúdormintalcarrer

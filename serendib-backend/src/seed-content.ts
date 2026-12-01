import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { prisma } from './db.js';
const data = JSON.parse(readFileSync(new URL('./bootstrap-content.json', import.meta.url), 'utf8'));
async function main() {
  await prisma.$transaction(async tx => {
    if (await tx.contentImport.findUnique({ where: { id: 'public-guide-v1' } })) {
      console.log('Public content already imported; admin edits preserved.'); return;
    }
    const categoryIds = new Map<string, number>();
    for (const place of data.destinations) {
      const item = data.categories.find((c: any) => c.name === place.category.name);
      const category = await tx.category.upsert({ where: { slug: place.category.slug }, update: {}, create: { name: place.category.name, slug: place.category.slug, description: item?.line, imageUrl: item?.image, tag: item?.tag } });
      categoryIds.set(category.name, category.id);
    }
    const destinationIds = new Map<number, number>();
    for (const place of data.destinations) {
      const { id, category, sections, ...fields } = place;
      fields.categoryId = categoryIds.get(category.name);
      const existing = await tx.destination.findUnique({ where: { slug: fields.slug } });
      const item = existing ?? await tx.destination.create({ data: { id, ...fields, sections: { create: sections } } });
      destinationIds.set(id, item.id);
    }
    await tx.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"Destination"','id'), COALESCE((SELECT MAX(id) FROM "Destination"),1), true)`);
    for (const kind of ['guides','experiences','journeys','settings']) {
      for (const entry of data[kind]) {
        const { id, ...fields } = entry;
        if (kind === 'experiences') fields.destinationId = destinationIds.get(fields.destinationId) ?? fields.destinationId;
        const key = String(id);
        await tx.siteRecord.upsert({ where: { kind_key: { kind, key } }, update: {}, create: { id: `${kind}:${key}`, kind, key, data: fields } });
      }
    }
    await tx.contentImport.create({ data: { id: 'public-guide-v1' } });
    console.log('Imported public guide: 12 destinations, 4 categories, 3 guides, 8 experiences, 3 journeys and page settings.');
  }, { timeout: 60000 });
}
main().catch(e => { console.error(e); process.exitCode=1; }).finally(()=>prisma.$disconnect());

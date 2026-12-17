import { PrismaClient, ProjectStatus } from "@prisma/client";
import { SEED_COMPONENTS } from "./seed-data/components";
import { SEED_KITS } from "./seed-data/kits";
import { SEED_PROJECTS } from "./seed-data/projects";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding RoboCraft database...");

  // 1. Ensure curator & sample student users exist
  const curator = await prisma.user.upsert({
    where: { email: "curator@robocraft.dev" },
    update: {},
    create: {
      email: "curator@robocraft.dev",
      username: "robocraft-curator",
      name: "RoboCraft Curators",
      role: "STUDENT",
      githubUrl: "https://github.com/ibrahimsaqib-ai/RoboCraft",
    },
  });

  // 2. Upsert canonical components
  const componentMap = new Map<string, string>();
  for (const comp of SEED_COMPONENTS) {
    const record = await prisma.component.upsert({
      where: { slug: comp.slug },
      update: {
        name: comp.name,
        category: comp.category,
        aliases: comp.aliases,
        equivalentGroup: comp.equivalentGroup ?? null,
        isCommonPassive: comp.isCommonPassive ?? false,
      },
      create: {
        slug: comp.slug,
        name: comp.name,
        category: comp.category,
        aliases: comp.aliases,
        equivalentGroup: comp.equivalentGroup ?? null,
        isCommonPassive: comp.isCommonPassive ?? false,
      },
    });
    componentMap.set(comp.slug, record.id);
  }
  console.log(`Seeded ${componentMap.size} canonical components.`);

  // 3. Upsert starter kit presets
  for (const kit of SEED_KITS) {
    const kitRecord = await prisma.starterKit.upsert({
      where: { slug: kit.slug },
      update: {
        name: kit.name,
        description: kit.description,
      },
      create: {
        slug: kit.slug,
        name: kit.name,
        description: kit.description,
      },
    });

    await prisma.starterKitComponent.deleteMany({
      where: { kitId: kitRecord.id },
    });

    const kitItems = kit.componentSlugs
      .map((slug) => componentMap.get(slug))
      .filter((id): id is string => Boolean(id))
      .map((componentId) => ({
        kitId: kitRecord.id,
        componentId,
      }));

    if (kitItems.length > 0) {
      await prisma.starterKitComponent.createMany({
        data: kitItems,
        skipDuplicates: true,
      });
    }
  }
  console.log(`Seeded ${SEED_KITS.length} starter kit presets.`);

  // 4. Upsert curated & community projects with BOMs
  for (const proj of SEED_PROJECTS) {
    const projectRecord = await prisma.project.upsert({
      where: { slug: proj.slug },
      update: {
        title: proj.title,
        summary: proj.summary,
        difficulty: proj.difficulty,
        buildTime: proj.buildTime,
        domain: proj.domain,
        sourceType: proj.sourceType,
        status: ProjectStatus.APPROVED,
        sourceSite: proj.sourceSite ?? null,
        externalUrl: proj.externalUrl ?? null,
        markdownGuide: proj.markdownGuide ?? null,
        pinoutTable: proj.pinoutTable ?? undefined,
        githubUrl: proj.githubUrl ?? null,
        youtubeUrl: proj.youtubeUrl ?? null,
        schematicUrl: proj.schematicUrl ?? null,
        inputVoltage: proj.inputVoltage ?? null,
        logicLevel: proj.logicLevel ?? null,
        powerSource: proj.powerSource ?? null,
        safetyWarnings: proj.safetyWarnings ?? [],
        codeSnippet: proj.codeSnippet ?? null,
        codeLanguage: proj.codeLanguage ?? null,
        requiredLibraries: proj.requiredLibraries ?? [],
        tags: proj.tags,
        authorId: curator.id,
      },
      create: {
        slug: proj.slug,
        title: proj.title,
        summary: proj.summary,
        difficulty: proj.difficulty,
        buildTime: proj.buildTime,
        domain: proj.domain,
        sourceType: proj.sourceType,
        status: ProjectStatus.APPROVED,
        sourceSite: proj.sourceSite ?? null,
        externalUrl: proj.externalUrl ?? null,
        markdownGuide: proj.markdownGuide ?? null,
        pinoutTable: proj.pinoutTable ?? undefined,
        githubUrl: proj.githubUrl ?? null,
        youtubeUrl: proj.youtubeUrl ?? null,
        schematicUrl: proj.schematicUrl ?? null,
        inputVoltage: proj.inputVoltage ?? null,
        logicLevel: proj.logicLevel ?? null,
        powerSource: proj.powerSource ?? null,
        safetyWarnings: proj.safetyWarnings ?? [],
        codeSnippet: proj.codeSnippet ?? null,
        codeLanguage: proj.codeLanguage ?? null,
        requiredLibraries: proj.requiredLibraries ?? [],
        tags: proj.tags,
        authorId: curator.id,
      },
    });

    await prisma.projectComponent.deleteMany({
      where: { projectId: projectRecord.id },
    });

    const bomRows = proj.bom.map((item) => {
      const componentId = componentMap.get(item.componentSlug);
      if (!componentId) {
        throw new Error(
          `Unknown componentSlug "${item.componentSlug}" in project "${proj.slug}"`
        );
      }
      return {
        projectId: projectRecord.id,
        componentId,
        quantity: item.quantity ?? 1,
        isOptional: item.isOptional ?? false,
        notes: item.notes ?? null,
      };
    });

    await prisma.projectComponent.createMany({
      data: bomRows,
      skipDuplicates: true,
    });
  }

  console.log(`Seeded ${SEED_PROJECTS.length} projects.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import type { SkillCategory, Experience } from '../data/portfolio-data';

export interface SkillUsage {
  skill: string;
  categoryId: string;
  usageCount: number;
  usedIn: string[];
}

export function computeSkillUsage(
  skills: SkillCategory[],
  experiences: Experience[],
): SkillUsage[] {
  const result: SkillUsage[] = [];

  for (const cat of skills) {
    for (const skill of cat.items) {
      const usedIn: string[] = [];
      for (const exp of experiences) {
        const hit = exp.techTags.some(
          (tag) => tag.trim().toLowerCase() === skill.trim().toLowerCase(),
        );
        if (hit) usedIn.push(exp.company);
      }
      result.push({
        skill,
        categoryId: cat.id,
        usageCount: usedIn.length,
        usedIn,
      });
    }
  }

  return result;
}

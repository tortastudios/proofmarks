// The site's /.well-known/agent-skills/ index (discovery schema 0.2.0), where the AgentSkills CLI and agents such as
// Hermes look for the skills a site publishes: each skill's SKILL.md by name, with its SHA-256 digest.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';

export const schema = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json';

export async function agentSkills(skillsDir) {
  const names = (await readdir(skillsDir, { withFileTypes: true }))
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
  const skills = [];
  for (const name of names) {
    const text = await readFile(path.join(skillsDir, name, 'SKILL.md'), 'utf8');
    const { description } = parse(/^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? '') ?? {};
    skills.push({
      name,
      type: 'skill-md',
      description,
      url: `/.well-known/agent-skills/${name}/SKILL.md`,
      digest: `sha256:${createHash('sha256').update(text).digest('hex')}`,
      text,
    });
  }
  return skills;
}

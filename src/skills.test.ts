import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { parse } from 'yaml';

// `npx skills add tortastudios/proofmarks` parses each SKILL.md's frontmatter with this same parser, and skips a skill
// it can't read without saying so to the agent: an unquoted "stack: npm" once dropped the setup skill.
test('every skill has frontmatter the skills CLI can read, with its folder name and a description', async () => {
  const root = new URL('../skills/', import.meta.url);
  const names = (await readdir(root, { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name);
  assert.deepEqual(names.sort(), ['proofmarks', 'proofmarks-self-driving']);
  for (const name of names) {
    const text = await readFile(new URL(`${name}/SKILL.md`, root), 'utf8');
    const block = /^---\n([\s\S]*?)\n---\n/.exec(text);
    assert.ok(block, `${name} has frontmatter`);
    const meta = parse(block[1]!) as { name?: unknown; description?: unknown };
    assert.equal(meta.name, name);
    assert.ok(typeof meta.description === 'string' && meta.description.length > 40, `${name} has a description`);
  }
});

test("proofmarks.dev's skills index lists every skill by name, with the digest of the file it serves", async () => {
  const { agentSkills, schema } = await import('../scripts/agent-skills.mjs');
  const skills = await agentSkills(new URL('../skills/', import.meta.url).pathname);
  assert.equal(schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
  assert.deepEqual(
    skills.map((skill: { name: string }) => skill.name),
    ['proofmarks', 'proofmarks-self-driving'],
  );
  for (const skill of skills) {
    assert.match(skill.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.equal(skill.type, 'skill-md');
    assert.ok(
      skill.description && skill.description.length <= 1024,
      `${skill.name} has a description of 1,024 characters or fewer`,
    );
    assert.equal(skill.url, `/.well-known/agent-skills/${skill.name}/SKILL.md`);
    const file = await readFile(new URL(`../skills/${skill.name}/SKILL.md`, import.meta.url), 'utf8');
    assert.equal(skill.text, file);
    assert.equal(skill.digest, 'sha256:' + createHash('sha256').update(file).digest('hex'));
  }
});

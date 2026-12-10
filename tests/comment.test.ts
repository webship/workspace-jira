/**
 * The comment a started session leaves on its workitem: its closing line is the
 * `session_comment_footer` setting, signed with the dashboard's own name.
 */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import os from 'os';
import path from 'path';

import { DEFAULT_FOOTER, sessionComment, workspaceName } from '../src/lib/comment';

const configWith = (styleYml: string | null) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jira-comment-'));
  if (styleYml !== null) fs.writeFileSync(path.join(dir, 'style.yml'), styleYml);
  return dir;
};
const run = { session: 'dev--blog1--jira-webship-2199', where: 'https://workspace.test/terminal/x', claudeId: 'abc', project: 'blog1', workspace: 'dev' };

test('the dashboard name comes from style.yml, quoted or not, and is "Workspace" without one', () => {
  assert.strictEqual(workspaceName(configWith('workspace_name: Varbase Workspace\nmode: light\n')), 'Varbase Workspace');
  assert.strictEqual(workspaceName(configWith('workspace_name: "Acme Hub"\n')), 'Acme Hub');
  assert.strictEqual(workspaceName(configWith('mode: light\n')), 'Workspace');
  assert.strictEqual(workspaceName(configWith(null)), 'Workspace');
  assert.strictEqual(workspaceName(''), 'Workspace');
});

test('by default the closing line names this workspace and says where the session runs', () => {
  const body = sessionComment({}, run, configWith('workspace_name: Varbase Workspace\n'));
  const lines = body.split('\n');
  assert.strictEqual(lines[0], '🤖 Claude Code is working on this in **blog1** (dev).');
  assert.ok(lines.includes('- session: `dev--blog1--jira-webship-2199`'));
  assert.ok(lines.includes('- resume the conversation on that machine: `claude --resume abc`'));
  assert.strictEqual(lines[lines.length - 1], '_Started from the Varbase Workspace dashboard. The session runs on that machine, not on claude.ai._');
  assert.ok(!body.includes('Webship Workspace'), 'the product name is not written into a workspace that has its own');
  assert.ok(DEFAULT_FOOTER.includes('{workspace_name}'));
});

test('a line of your own fills the placeholders; an empty line is no line', () => {
  const custom = sessionComment({ session_comment_footer: 'Run {session} on {project} ({workspace}) by {workspace_name}.' }, run, configWith('workspace_name: Hub\n'));
  assert.ok(custom.endsWith('\nRun dev--blog1--jira-webship-2199 on blog1 (dev) by Hub.'));
  const none = sessionComment({ session_comment_footer: '' }, run, configWith(null));
  assert.ok(none.endsWith('- resume the conversation on that machine: `claude --resume abc`'), 'nothing after the identity lines');
  assert.ok(!none.endsWith('\n'));
});

test('without a project the headline stays short, and no claude id means no resume line', () => {
  const body = sessionComment({}, { session: 's1', where: 'https://workspace.test/terminal/s1' }, configWith(null));
  assert.strictEqual(body.split('\n')[0], '🤖 Claude Code is working on this.');
  assert.ok(!body.includes('resume'));
  assert.ok(body.endsWith('_Started from the Workspace dashboard. The session runs on that machine, not on claude.ai._'));
});

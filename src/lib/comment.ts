/**
 * The comment a started session leaves on its workitem: only the session's identity, never a
 * transcript or anything the agent said. Its closing line is a setting, so a workspace signs with
 * its own name; `{workspace_name}` is the dashboard's name from core/config/style.yml.
 */

import fs from 'fs';
import path from 'path';

export const DEFAULT_FOOTER =
  '_Started from the {workspace_name} dashboard. The session runs on that machine, not on claude.ai._';

/** The config folder the core uses: WORKSPACE_CONFIG, else <WORKSPACE_ROOT>/core/config. */
function defaultConfigDir(): string {
  if (process.env.WORKSPACE_CONFIG) return process.env.WORKSPACE_CONFIG;
  return process.env.WORKSPACE_ROOT ? path.join(process.env.WORKSPACE_ROOT, 'core', 'config') : '';
}

/** The dashboard's `workspace_name` from style.yml, or "Workspace" when there is none. */
export function workspaceName(configDir: string = defaultConfigDir()): string {
  if (!configDir) return 'Workspace';
  try {
    const m = fs.readFileSync(path.join(configDir, 'style.yml'), 'utf8').match(/^workspace_name:[ \t]*(.+?)[ \t]*$/m);
    const v = m ? m[1].replace(/^(['"])(.*)\1$/, '$2').trim() : '';
    return v || 'Workspace';
  } catch (_) {
    return 'Workspace';
  }
}

export interface SessionCommentInput {
  session: string;
  where: string;
  claudeId?: string;
  project?: string;
  workspace?: string;
}

/** The whole comment. An absent `session_comment_footer` is the default line; an empty one drops it. */
export function sessionComment(settings: Record<string, any>, input: SessionCommentInput, configDir?: string): string {
  const { session, where, claudeId, project, workspace } = input;
  const raw = settings.session_comment_footer;
  const template = raw === undefined || raw === null ? DEFAULT_FOOTER : String(raw);
  const fill: Record<string, string> = {
    workspace_name: workspaceName(configDir),
    project: project || '',
    workspace: workspace || '',
    session,
  };
  const footer = template.replace(/\{(workspace_name|project|workspace|session)\}/g, (_, k) => fill[k]).trim();
  return [
    `🤖 Claude Code is working on this${project ? ` in **${project}** (${workspace})` : ''}.`,
    '',
    `- session: \`${session}\``,
    `- watch it: ${where}`,
    ...(claudeId ? [`- resume the conversation on that machine: \`claude --resume ${claudeId}\``] : []),
    ...(footer ? ['', footer] : []),
  ].join('\n');
}

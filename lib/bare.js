// Remove comments and literals so stipulations look only at real code.
export const bareCode = src => src
  .replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => (m[0] === '/' ? ' ' : '""'));

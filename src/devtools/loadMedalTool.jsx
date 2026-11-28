// 只在開發模式由 App.jsx 動態載入（正式 build 會把那個分支整段移除）。
// 成就建立工具放在 ./medalTool/，可以被 .gitignore 排除；資料夾不存在時顯示提示，不會讓編譯失敗。
const ctx = require.context("./", true, /^\.\/medalTool\/index\.jsx$/);
const keys = ctx.keys();

const NotInstalled = () => <p style={{ padding: 16 }}>找不到成就建立工具（src/devtools/medalTool/）。</p>;

export default keys.length ? ctx(keys[0]).default : NotInstalled;
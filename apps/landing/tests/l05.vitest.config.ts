import { getViteConfig } from "astro/config";
const config = {
  plugins: [],
  test: { include: ["tests/l05.container.test.ts"] },
};
export default getViteConfig(config);

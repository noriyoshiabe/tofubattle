import { faker } from "@faker-js/faker";

export default function FakerLoader() {
  const virtualModuleId = "virtual:faker";
  const resolvedVirtualModuleId = "\0" + virtualModuleId;

  return {
    name: "faker-loader",

    resolveId(id) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId
      }
    },

    load(id) {
      if (id === resolvedVirtualModuleId) {
        return `export const firstNames = ${JSON.stringify(faker.definitions.person.first_name.generic)};`;
      }
    },
  }
}

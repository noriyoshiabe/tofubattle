import { promises } from "fs";

export default function GLTFLoader() {
  return {
    name: "gltf-loader",

    async transform(_src, id) {
      if (id.endsWith(".glb")) {
        this.addWatchFile(id);

        const buffer = await promises.readFile(id);

        const magic = buffer.slice(0, 4).toString();
        const version = buffer.slice(4, 8).readUint32LE(0);

        if (magic != "glTF" || version != 2) {
          throw new Error(`Unsupported gltf file format magic=${magic} version=${version}`);
        }

        const length = buffer.slice(8, 12).readUint32LE(0);
        let _buffer = buffer.slice(12, length);
        let _remain = length - 12;

        const chunk0Length = _buffer.slice(0, 4).readUint32LE(0);
        const chunk0Type = _buffer.slice(4, 8).toString();
        if (chunk0Type != "JSON") {
          throw new Error(`Unsupported gltf file format chunk0Type=${chunk0Type}`);
        }
        const jsonString = _buffer.slice(8, 8 + chunk0Length).toString();

        _buffer = _buffer.slice(8 + chunk0Length);
        _remain -= 8 + chunk0Length;

        const chunk1Length = _buffer.slice(0, 4).readUint32LE(0);
        const chunk1Type = _buffer.slice(4, 7).toString();
        if (chunk1Type != "BIN") {
          throw new Error(`Unsupported gltf file format chunk1Type=[${chunk1Type}]`);
        }
        const binaryBuffer = _buffer.slice(8, 8 + chunk1Length);

        _remain -= 8 + chunk1Length;

        if (_remain != 0) {
          throw new Error(`Unexpected remain bytes. remain=${_remain}`);
        }

        const byteArray = new Uint8Array(binaryBuffer);
        let binaryString = '';
        for (let i = 0; i < byteArray.length; i++) {
          binaryString += String.fromCharCode(byteArray[i]);
        }

        return {
          code: `export default {
            content: ${jsonString},
            buffer: Uint8Array.from(atob("${btoa(binaryString)}"), b => b.charCodeAt(0)).buffer,
          };`,
          map: null,
        };
      }
    }
  };
};

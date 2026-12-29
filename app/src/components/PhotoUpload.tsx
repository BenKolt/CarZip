import { Camera } from "lucide-react";
import type { AppModel } from "../hooks/useCarZip";
export function PhotoUpload({ upload }: Pick<AppModel, "upload">) {
  return (
    <label className="upload">
      <Camera />
      Добавить фото
      <input
        className="fileButtonInput"
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
    </label>
  );
}

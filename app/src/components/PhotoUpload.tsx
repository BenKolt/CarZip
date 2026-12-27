import { Camera } from "lucide-react";
import type { AppModel } from "../hooks/useCarZip";
export function PhotoUpload({ upload }: Pick<AppModel, "upload">) {
  return (
    <label className="upload">
      <Camera />
      Добавить фото
      <input
        hidden
        type="file"
        accept="image/*"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
    </label>
  );
}

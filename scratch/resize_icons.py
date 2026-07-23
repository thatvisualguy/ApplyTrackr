import os
from PIL import Image

def resize_icon():
    source_path = r"C:\Users\Admin\.gemini\antigravity-ide\brain\295c5a59-c6dd-4863-8aa1-223f635b3c70\applytrackr_app_icon_1784829109349.png"
    public_dir = r"e:\Apps\ApplyTrackr\public"
    
    if not os.path.exists(source_path):
        print(f"Source file {source_path} not found.")
        return
        
    img = Image.open(source_path)
    
    # Ensure public dir exists
    os.makedirs(public_dir, exist_ok=True)
    
    # Save as 192x192
    img_192 = img.resize((192, 192), Image.Resampling.LANCZOS)
    img_192.save(os.path.join(public_dir, "icon-192x192.png"), "PNG")
    print("Saved 192x192 icon.")
    
    # Save as 512x512
    img_512 = img.resize((512, 512), Image.Resampling.LANCZOS)
    img_512.save(os.path.join(public_dir, "icon-512x512.png"), "PNG")
    print("Saved 512x512 icon.")

if __name__ == "__main__":
    resize_icon()

# NutriAI – AI-Powered Food Labeling & Nutrition Estimation  

NutriAI is a **mobile-first progressive web app (PWA)** that lets users upload food images, automatically detect and segment ingredients using AI, label them, and estimate nutrition facts. The system integrates **Mistral** for ingredient detection, **SAM2** for segmentation, and a custom nutrition estimation API.  

---

## Features  

### 🖼️ Image Upload & Processing
- Upload dish images directly in the browser.  
- Automatic dish name suggestion with dynamic autocomplete.  
- Mobile-friendly interface with responsive layouts.  

### 🧠 AI-Powered Detection & Segmentation  
- **Mistral** detects ingredients in the dish.  
- **SAM2** segments each ingredient into polygons.  
- Users can manually add, edit, or delete segments for accuracy.  

### 🏷️ Labeling & Ingredient Management  
- Autocomplete for ingredient names using dynamic lists.  
- Label individual ingredients or edit existing labels.  
- Smooth transition between **Segmenting** and **Labeling** modes.  

### 🍎 Nutrition Estimation  
- Automatic nutrition fact retrieval per ingredient.  
- Portion scaling using **ingredient area ratio** to estimate macros.  
- Total nutritional summary (protein, carbs, fat) per dish.  

### 🎨 Interactive Canvas (Powered by react-konva)  
- Touch-friendly polygon editing.  
- Vertex dragging, adding, and deleting.  
- Distinct colors for each ingredient region.  

---

## Tech Stack  

| Technology         | Purpose                                         |
|--------------------|-------------------------------------------------|
| **Next.js + React** | Frontend framework and PWA support              |
| **TypeScript**      | Type-safe development                           |
| **React-Konva**     | Canvas-based ingredient segmentation            |
| **Mistral API**      | AI-based ingredient detection                   |
| **SAM2**            | Image segmentation model                        |
| **Firebase**        | Storing dynamic dish & ingredient lists         |
| **TailwindCSS**     | Modern UI styling                               |

---

## Core Workflow  

1. **Upload Image** → Dish photo is processed by Mistral & SAM2.  
2. **AI Detection** → Ingredients are auto-detected and segmented.  
3. **Manual Editing** → Users can add, delete, or adjust polygons.  
4. **Labeling** → Ingredients are labeled with autocomplete support.  
5. **Nutrition Estimation** → Nutrition facts auto-calculated using area ratio.  
6. **Submit Dish** → Data stored for building nutrition datasets. 

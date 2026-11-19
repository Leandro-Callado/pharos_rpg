import type { Character } from "@/types/rpg";
import * as Clipboard from "expo-clipboard";

interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
}

type ShowAlertFn = (title: string, message?: string, buttons?: AlertButton[]) => void;

/** Copia a ficha atual em JSON para a área de transferência. */
export async function exportCharacterToClipboard(
  character: Character,
  showAlert: ShowAlertFn,
): Promise<void> {
  try {
    await Clipboard.setStringAsync(JSON.stringify(character));
    showAlert(
      "Ficha Copiada!",
      "Os dados do personagem foram copiados para a área de transferência.",
    );
  } catch {
    showAlert("Erro", "Falha ao copiar dados para a área de transferência.");
  }
}

/** Lê JSON da área de transferência e confirma antes de substituir a ficha atual. */
export async function importCharacterFromClipboard(
  importCharacter: (data: Character) => void,
  showAlert: ShowAlertFn,
): Promise<void> {
  try {
    const content = await Clipboard.getStringAsync();
    if (!content) {
      showAlert("Erro", "Área de transferência vazia.");
      return;
    }

    const parsedData = JSON.parse(content) as Character;
    if (!parsedData.name || !parsedData.stats) {
      showAlert(
        "Inválido",
        "O texto copiado não parece ser uma ficha de personagem válida.",
      );
      return;
    }

    showAlert(
      "Importar Ficha",
      `Deseja substituir o personagem atual por "${parsedData.name}"?\n\nIsso apagará os dados atuais deste app.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sim, Substituir",
          style: "destructive",
          onPress: () => importCharacter(parsedData),
        },
      ],
    );
  } catch {
    showAlert(
      "Erro",
      "Falha ao ler ou processar a ficha. O formato está correto?",
    );
  }
}

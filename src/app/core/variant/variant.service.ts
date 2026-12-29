import { inject, Injectable, signal, type WritableSignal } from '@angular/core';

import type { GameDefinition } from '../../games/game.model';
import { type ActiveTheme, resolveTheme, variantKey } from '../../theme/active-theme';
import type { StorageSchema } from '../storage/storage-envelope';
import { StorageService } from '../storage/storage.service';

const schema = (gameId: string): StorageSchema<string> => ({ key: variantKey(gameId), currentVersion: 1, migrations: {} });

/**
 * Which look the player picked for a game that offers more than one
 * (`GameTheme.variants`, such as Persona Q's two teams). Reactive: the shell
 * re-themes when a choice changes, wherever the switch was pressed.
 */
@Injectable({ providedIn: 'root' })
export class VariantService {
  private readonly storage = inject(StorageService);
  private readonly chosen = new Map<string, WritableSignal<string | null>>();

  /** The game's theme with the current choice applied. */
  themeFor(game: GameDefinition): ActiveTheme {
    return resolveTheme(game, this.slot(game.id)());
  }

  choose(game: GameDefinition, id: string): void {
    this.slot(game.id).set(id);
    this.storage.write(schema(game.id), id);
  }

  /** Forget the choice, back to the game's first variant. */
  reset(game: GameDefinition): void {
    this.slot(game.id).set(null);
    this.storage.remove(variantKey(game.id));
  }

  private slot(gameId: string): WritableSignal<string | null> {
    let slot = this.chosen.get(gameId);
    if (!slot) {
      const read = this.storage.read(schema(gameId));
      slot = signal(read.status === 'ok' && typeof read.data === 'string' ? read.data : null);
      this.chosen.set(gameId, slot);
    }
    return slot;
  }
}

// Install on the server for gameplay and on clients for matching tooltips.
// Values are the displayed stats for an unenchanted item on a standard player.
const lccGearStats = {
  'aquamirae:shatterspike': { damage: 11 },

  'cataclysm:gauntlet_of_bulwark': { damage: 6 },
  'cataclysm:gauntlet_of_guard': { damage: 6 },
  'cataclysm:gauntlet_of_maelstrom': { damage: 6 },
  'cataclysm:meat_shredder': { damage: 6.5 },
  'cataclysm:soul_render': { damage: 9.5 },
  'cataclysm:tidal_claws': { damage: 6 },
  'cataclysm:the_annihilator': { damage: 10 },
  'cataclysm:the_immolator': { damage: 14 },

  'cataclysm:bone_reptile_helmet': { armor: 4, toughness: 2 },
  'cataclysm:bone_reptile_chestplate': { armor: 9, toughness: 2 },
  'cataclysm:cursium_helmet': { armor: 3, toughness: 3 },
  'cataclysm:cursium_chestplate': { armor: 9, toughness: 3 },
  'cataclysm:cursium_leggings': { armor: 6, toughness: 3 },
  'cataclysm:cursium_boots': { armor: 3, toughness: 3 },

  'deeperdarker:warden_helmet': { armor: 3, toughness: 3 },
  'deeperdarker:warden_chestplate': { armor: 8, toughness: 3 },
  'deeperdarker:warden_leggings': { armor: 6, toughness: 3 },
  'deeperdarker:warden_boots': { armor: 3, toughness: 3 }
}

const $LccGearAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const $LccGearModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $LccGearEvent = Java.loadClass('net.neoforged.neoforge.event.ItemAttributeModifierEvent')

NativeEvents.onEvent($LccGearEvent, event => {
  var stats = lccGearStats[String(event.getItemStack().id)]
  if (!stats) return

  // Snapshot before replacing entries. Leave other modifiers and bonus rolls intact.
  var entries = event.getModifiers().toArray()
  for (var i = 0; i < entries.length; i++) {
    var entry = entries[i]
    var attribute = entry.attribute()
    var modifier = entry.modifier()
    var id = String(modifier.id())
    var amount
    if (stats.damage != null && id === 'minecraft:base_attack_damage' && attribute.equals($LccGearAttributes.ATTACK_DAMAGE)) {
      amount = stats.damage - 1 // The player already supplies one point.
    } else if (stats.armor != null && (id.startsWith('minecraft:armor.') || id === 'deeperdarker:armor.warden')) {
      if (attribute.equals($LccGearAttributes.ARMOR)) amount = stats.armor
      else if (attribute.equals($LccGearAttributes.ARMOR_TOUGHNESS)) amount = stats.toughness
      else continue
    } else continue

    event.replaceModifier(attribute, new $LccGearModifier(modifier.id(), amount, modifier.operation()), entry.slot())
  }
})

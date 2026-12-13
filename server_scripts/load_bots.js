// Minecraft 1.21.1 / NeoForge 21.1.248 / KubeJS 2101.7.2 / Rhino 2101.2.7.
// Registered ServerPlayers, with a mock transport rather than a Minecraft client.
;(function () {
  // Use function-scoped locals throughout: installed Rhino has lexical-scope
  // redeclaration bugs in repeated loop/try/callback execution.
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var ClientInformation = Java.loadClass('net.minecraft.server.level.ClientInformation')
  var GameProfile = Java.loadClass('com.mojang.authlib.GameProfile')
  var UUID = Java.loadClass('java.util.UUID')
  var BotConnection = Java.loadClass('lcc.loadbots.BotConnection')
  var Cookie = Java.loadClass('net.minecraft.server.network.CommonListenerCookie')
  var GameType = Java.loadClass('net.minecraft.world.level.GameType')
  var LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  var Witch = Java.loadClass('net.minecraft.world.entity.monster.Witch')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  var AbstractArrow = Java.loadClass('net.minecraft.world.entity.projectile.AbstractArrow')
  var ArrowPickup = Java.loadClass('net.minecraft.world.entity.projectile.AbstractArrow$Pickup')
  var CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var ArmorItem = Java.loadClass('net.minecraft.world.item.ArmorItem')
  var EnchantmentHelper = Java.loadClass('net.minecraft.world.item.enchantment.EnchantmentHelper')
  var EnchantmentEffects = Java.loadClass('net.minecraft.world.item.enchantment.EnchantmentEffectComponents')
  var EnchantmentTags = Java.loadClass('net.minecraft.tags.EnchantmentTags')
  var SwordItem = Java.loadClass('net.minecraft.world.item.SwordItem')
  var AxeItem = Java.loadClass('net.minecraft.world.item.AxeItem')
  var DiggerItem = Java.loadClass('net.minecraft.world.item.DiggerItem')
  var MaceItem = Java.loadClass('net.minecraft.world.item.MaceItem')
  var TridentItem = Java.loadClass('net.minecraft.world.item.TridentItem')
  var ProjectileWeaponItem = Java.loadClass('net.minecraft.world.item.ProjectileWeaponItem')
  var CrossbowItem = Java.loadClass('net.minecraft.world.item.CrossbowItem')
  var ArrowItem = Java.loadClass('net.minecraft.world.item.ArrowItem')
  var ItemTags = Java.loadClass('net.minecraft.tags.ItemTags')
  var FluidTags = Java.loadClass('net.minecraft.tags.FluidTags')
  var Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var Hand = Java.loadClass('net.minecraft.world.InteractionHand')
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var Direction = Java.loadClass('net.minecraft.core.Direction')
  var Axis = Java.loadClass('net.minecraft.core.Direction$Axis')
  var DoorBlock = Java.loadClass('net.minecraft.world.level.block.DoorBlock')
  var GateBlock = Java.loadClass('net.minecraft.world.level.block.FenceGateBlock')
  var BedBlock = Java.loadClass('net.minecraft.world.level.block.BedBlock')
  var BedBlockEntity = Java.loadClass('net.minecraft.world.level.block.entity.BedBlockEntity')
  var BedPart = Java.loadClass('net.minecraft.world.level.block.state.properties.BedPart')
  var DoubleBlockHalf = Java.loadClass('net.minecraft.world.level.block.state.properties.DoubleBlockHalf')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  var ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  var ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  var BlockHit = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
  var EntityType = Java.loadClass('net.minecraft.world.entity.EntityType')
  var IntegerArgument = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')
  var StringArgument = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
  var MAX_BOTS = 100
  var MAX_DROP = 2
  var MELEE_RANGE_SQUARED = 7.29
  var RANGED_RANGE_SQUARED = 144
  var LOW_AIR_FRACTION = 0.30
  var BED_RANGE = 32
  var BED_VERTICAL_RANGE = 8
  var TAG = 'lcc_load_bot'
  var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var LadderBlock = Java.loadClass('net.minecraft.world.level.block.LadderBlock')
  var ladders = TagKey.create(Registries.BLOCK, ResourceLocation.parse('c:ladders'))
  var LootrBlock, LootrCart, LootrInventory
  if (Platform.isLoaded('lootr')) {
    LootrBlock = Java.loadClass('noobanidus.mods.lootr.common.api.data.blockentity.ILootrBlockEntity')
    LootrCart = Java.loadClass('noobanidus.mods.lootr.common.entity.LootrChestMinecartEntity')
    LootrInventory = Java.loadClass('noobanidus.mods.lootr.common.api.data.inventory.ILootrInventory')
  }
  var graveBlock = null
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var DigAction, MiningHooks
  if (Platform.isLoaded('gravestone')) {
    graveBlock = BuiltInRegistries.BLOCK.getOptional(ResourceLocation.parse('gravestone:gravestone')).orElse(null)
    DigAction = Java.loadClass('net.minecraft.network.protocol.game.ServerboundPlayerActionPacket$Action')
    MiningHooks = Java.loadClass('net.neoforged.neoforge.common.CommonHooks')
  }
  var GRAVE_RANGE = 32
  var FOOD_ANIMALS = {
    'minecraft:cow': true, 'minecraft:mooshroom': true, 'minecraft:pig': true,
    'minecraft:sheep': true, 'minecraft:chicken': true, 'minecraft:rabbit': true,
    'minecraft:cod': true, 'minecraft:salmon': true, 'minecraft:tropical_fish': true,
    'cobblemon:pokemon': true
  }

  // Retain ownership across /reload. Never discover/remove players by name or tag.
  if (!global.lccLoadBots) throw new Error('Load bots require startup_scripts/load_bots.js. Restart the server after installation.')
  var state = global.lccLoadBots
  var routeBudget = 0
  var bedScanBudget = 0
  var lootrScanBudget = 0
  var ladderScanBudget = 0
  var ownedPlayers = {}
  for (var existing = 0; existing < state.bots.length; existing++) {
    ownedPlayers[String(state.bots[existing].player.getGameProfile().getId())] = state.bots[existing].player
  }

  function say(source, message) {
    var text = Text.of(message)
    source.sendSuccess(text, false)
  }

  function transport() {
    // Rhino 2101.2.7 JavaAdapter crashes while wrapping a null Java callback,
    // before a JS send override can run. Keep the transport boundary in Java.
    var connection = new BotConnection()
    return { connection: connection, channel: connection.channel() }
  }

  function forget(index, server) {
    var bot = state.bots[index]
    stopGrave(bot)
    stopRanged(bot)
    closePassage(bot)
    if (bot.shelter != null && bot.player.isSleeping()) bot.player.stopSleepInBed(true, true)
    // Keep the record if removal throws, so /loadbot remove all can retry.
    if (server.getPlayerList().getPlayer(bot.player.getGameProfile().getId()) === bot.player) {
      server.getPlayerList().remove(bot.player)
    }
    bot.transport.connection.closeTransport()
    delete ownedPlayers[String(bot.player.getGameProfile().getId())]
    state.bots.splice(index, 1)
  }

  function spawn(source, count) {
    var server = source.server
    var level = source.level
    var origin = source.getPosition()
    var runner = source.player
    var runnerId = runner == null ? null : runner.getGameProfile().getId()
    // Rhino's interpreter can leave a loop-local var unavailable after break.
    // Declare coordinates in this function's outer body before the search loop.
    var x = 0, y = 0, z = 0
    if (state.bots.length + count > MAX_BOTS) {
      source.sendFailure(Text.of('Limit: ' + MAX_BOTS + ' load bots. Remove existing bots first.'))
      return 0
    }
    var added = 0
    for (var i = 0; i < count; i++) {
      var bot = null
      try {
        var name = 'Adminity_' + state.next++
        while (server.getPlayerList().getPlayerByName(name) != null) name = 'Adminity_' + state.next++
        var profile = new GameProfile(UUID.randomUUID(), name)
        var player = new ServerPlayer(server, level, profile, ClientInformation.createDefault())
        var found = false
        for (var attempt = 0; attempt < 80; attempt++) {
          var angle = attempt * 2.399963229728653
          var radius = 2 + Math.sqrt(attempt) * 0.65
          x = origin.x + Math.cos(angle) * radius
          z = origin.z + Math.sin(angle) * radius
          y = Math.floor(origin.y) + (attempt % 5) - 2
          var standHeight = standingY(player, x, z, y)
          if (standHeight == null) continue
          y = standHeight
          // ServerPlayerKJS.setPositionAndRotation sends a teleport and requires
          // a connection. The raw three-coordinate setPos is safe before login.
          player.setPos(x, y, z)
          var bounds = player.getBoundingBox()
          var border = level.getWorldBorder()
          if (bounds.minX < border.getMinX() || bounds.maxX > border.getMaxX()
            || bounds.minZ < border.getMinZ() || bounds.maxZ > border.getMaxZ()) continue
          if (!level.noCollision(player, bounds) || !level.isUnobstructed(player) || level.containsAnyLiquid(bounds)) continue
          if (!level.getEntitiesOfClass(LivingEntity, bounds, function (e) { return e.isAlive() }).isEmpty()) continue
          found = true
          break
        }
        if (!found) throw new Error('No clear standing position near the command source.')
        var wire = transport()
        bot = { player: player, transport: wire, age: 0, goal: null, target: null, combat: 'hostile',
          radius: 3 + player.getRandom().nextInt(6), nextDecision: 0, safeTicks: 0, recovering: false }
        // Keep a countdown in owned state rather than a scheduled closure over
        // the spawn loop. It survives /reload and removal cancels it naturally.
        bot.spawnPlacement = { remaining: 20, runnerId: runnerId,
          level: level, x: origin.x, y: origin.y, z: origin.z,
          offsetX: x - origin.x, offsetY: y - origin.y, offsetZ: z - origin.z }
        // Track before login so a mod throwing midway through login can be cleaned up.
        state.bots.push(bot)
        ownedPlayers[String(profile.getId())] = player
        player.addTag(TAG)
        server.getPlayerList().placeNewPlayer(wire.connection, player, Cookie.createInitial(profile, false))
        if (!wire.connection.isConnected() || server.getPlayerList().getPlayer(player.getGameProfile().getId()) !== player) {
          throw new Error('A login hook rejected the load bot.')
        }
        // Login chooses the saved/default dimension. Use the public cross-level
        // teleport afterwards to restore this command's dimension and position.
        player['teleportTo(net.minecraft.server.level.ServerLevel,double,double,double,float,float)'](level, x, y, z, 0, 0)
        player.setGameMode(GameType.SURVIVAL)
        player.getInventory().selected = 0
        added++
      } catch (error) {
        console.error('[loadbot] Spawn failed: ' + String(error))
        if (error.javaException != null) error.javaException.printStackTrace()
        if (bot != null) {
          try { forget(state.bots.indexOf(bot), server) }
          catch (cleanupError) { console.error('[loadbot] Cleanup failed; retry /loadbot remove all: ' + String(cleanupError)) }
        }
        source.sendFailure(Text.of('Load bot spawn stopped: ' + String(error)))
        break
      }
    }
    say(source, 'Spawned ' + added + ' load bot(s); total ' + state.bots.length + '.')
    return added
  }

  function completeSpawnPlacement(bot, server) {
    var pending = bot.spawnPlacement
    var p = bot.player
    var runner = pending.runnerId == null ? null : server.getPlayerList().getPlayer(pending.runnerId)
    var level = runner == null ? pending.level : runner.level
    var ox = runner == null ? pending.x : runner.getX()
    var oy = runner == null ? pending.y : runner.getY()
    var oz = runner == null ? pending.z : runner.getZ()
    var y = null
    var x = 0, z = 0
    var box = p.getBoundingBox()
    for (var attempt = 0; attempt < 80; attempt++) {
      var angle = attempt * 2.399963229728653
      var radius = 2 + Math.sqrt(attempt) * 0.65
      x = ox + (attempt === 0 ? pending.offsetX : Math.cos(angle) * radius)
      z = oz + (attempt === 0 ? pending.offsetZ : Math.sin(angle) * radius)
      var referenceY = attempt === 0 ? oy + pending.offsetY : Math.floor(oy) + (attempt % 5) - 2
      y = standingY(p, x, z, referenceY, level)
      if (y == null) continue
      var bounds = box.move(x - p.getX(), y - p.getY(), z - p.getZ())
      if (!level.getEntitiesOfClass(LivingEntity, bounds, function (e) { return e !== p && e.isAlive() }).isEmpty()) continue
      p['teleportTo(net.minecraft.server.level.ServerLevel,double,double,double,float,float)'](level, x, y, z, 0, 0)
      bot.spawnPlacement = null
      bot.goal = null; bot.route = null; bot.target = null; bot.huntTarget = null
      bot.loot = null; bot.foodLoot = null; bot.danger = null; bot.retaliation = null
      bot.nextDecision = bot.age; bot.routeRetry = 0; bot.safeTicks = 0
      bot.lastX = p.getX(); bot.lastY = p.getY(); bot.lastZ = p.getZ(); bot.lastLevel = level
      return
    }
    throw new Error('No clear standing position near the command runner after login.')
  }

  function acceptable(bot, entity) {
    var p = bot.player
    if (bot.combat === 'off' || !(entity instanceof Mob) || entity instanceof Player) return false
    if (!entity.isAlive() || entity.isInvulnerable() || entity.isOnSameTeam(p)) return false
    if (entity.level !== p.level || p.distanceToEntitySqr(entity) > 144 || !p.hasLineOfSight(entity)) return false
    // Respect tamed pets and Cobblemon: mobs mode means ordinary Minecraft mobs.
    if (String(BuiltInRegistries.ENTITY_TYPE.getKey(entity.getEntityType())).indexOf('cobblemon:') === 0) return false
    if (entity instanceof TamableAnimal && entity.isTame()) return false
    return bot.combat === 'mobs' || entity instanceof Enemy || entity === p.getLastHurtByMob()
  }

  function retaliationTarget(bot, entity) {
    var p = bot.player
    return bot.combat !== 'off' && entity != null && entity instanceof LivingEntity && entity !== p
      && entity.isAlive() && !entity.isSpectator() && !entity.isInvulnerable() && !entity.isOnSameTeam(p)
      && entity.level === p.level && p.distanceToEntitySqr(entity) <= 256 && p.hasLineOfSight(entity)
  }

  function validTarget(bot, entity) {
    if (entity === bot.retaliation) return retaliationTarget(bot, entity)
    if (entity === bot.huntTarget) return bot.needsFood && foodAnimal(bot, entity)
    return acceptable(bot, entity)
  }

  function foodAnimal(bot, entity) {
    var p = bot.player
    return bot.combat !== 'off' && entity instanceof Mob && entity.isAlive() && !entity.isBaby()
      && !entity.isInvulnerable() && !entity.isOnSameTeam(p) && entity.level === p.level
      && p.distanceToEntitySqr(entity) <= 576 && p.hasLineOfSight(entity)
      && FOOD_ANIMALS[String(BuiltInRegistries.ENTITY_TYPE.getKey(entity.getEntityType()))] === true
  }

  function rangedWeapon(stack) {
    return !stack.isEmpty() && stack.getItem() instanceof ProjectileWeaponItem
  }

  function weapon(stack) {
    if (stack.isEmpty()) return false
    var item = stack.getItem()
    if (item instanceof SwordItem || item instanceof AxeItem || item instanceof MaceItem
      || item instanceof TridentItem || item instanceof ProjectileWeaponItem) return true
    if (item instanceof DiggerItem && BuiltInRegistries.ITEM.getKey(item).getNamespace() === 'minecraft') return false
    var addsDamage = false
    stack['forEachModifier(net.minecraft.world.entity.EquipmentSlot,java.util.function.BiConsumer)'](
      EquipmentSlot.MAINHAND, function (attribute, modifier) {
        if (Attributes.ATTACK_DAMAGE.equals(attribute) && modifier.amount() > 0) addsDamage = true
      })
    return addsDamage
  }

  function gearSlot(stack) {
    if (stack.isEmpty()) return null
    var item = stack.getItem()
    if (item instanceof ArmorItem) return item.getEquipmentSlot()
    return weapon(stack) ? EquipmentSlot.MAINHAND : null
  }

  function food(p, stack) {
    return stack.isEmpty() ? null : stack.getFoodProperties(p)
  }

  function spareWeapon(bot) {
    var p = bot.player
    return bot.spareWeaponSlot == null ? ItemStack.EMPTY : p.getInventory().getItem(bot.spareWeaponSlot)
  }

  function freePackSlot(p) {
    for (var i = 1; i < 36; i++) {
      if (p.getInventory().getItem(i).isEmpty()) return i
    }
    return -1
  }

  function gearStats(stack, slot) {
    var stats = [0, 0, 0, 0, 0]
    if (!rangedWeapon(stack)) {
      var attributes = slot === EquipmentSlot.MAINHAND
        ? [Attributes.ATTACK_DAMAGE, Attributes.ATTACK_SPEED]
        : [Attributes.ARMOR, Attributes.ARMOR_TOUGHNESS, Attributes.KNOCKBACK_RESISTANCE]
      stack['forEachModifier(net.minecraft.world.entity.EquipmentSlot,java.util.function.BiConsumer)'](
        slot, function (attribute, modifier) {
          for (var i = 0; i < attributes.length; i++) {
            if (attributes[i].equals(attribute)) stats[i] += modifier.amount()
          }
        })
    }
    var enchants = stack.getEnchantments()
    enchants.keySet().forEach(function (enchant) {
      var curse = enchant.tags().anyMatch(function (tag) { return EnchantmentTags.CURSE.equals(tag) })
      stats[3] += curse ? -enchants.getLevel(enchant) : enchants.getLevel(enchant)
    })
    stats[4] = stack.isDamageableItem() ? stack.getMaxDamage() - stack.getDamageValue() : Infinity
    return stats
  }

  function betterGear(stack, current, slot) {
    if (current.isEmpty()) return true
    if (slot !== EquipmentSlot.MAINHAND && EnchantmentHelper.has(current, EnchantmentEffects.PREVENT_ARMOR_CHANGE)) return false
    var candidate = gearStats(stack, slot)
    var equipped = gearStats(current, slot)
    for (var i = 0; i < candidate.length; i++) {
      if (candidate[i] !== equipped[i]) return candidate[i] > equipped[i]
    }
    return false
  }

  function isUpgrade(bot, stack, slot) {
    var p = bot.player
    var current = p.getItemBySlot(slot)
    if (slot === EquipmentSlot.MAINHAND && !current.isEmpty() && rangedWeapon(stack) !== rangedWeapon(current)) {
      current = spareWeapon(bot)
      if (current.isEmpty() && freePackSlot(p) < 0) return false
    }
    return betterGear(stack, current, slot)
  }

  function equipUpgrade(bot, stack, slot) {
    var p = bot.player
    var current = p.getItemBySlot(slot)
    if (slot === EquipmentSlot.MAINHAND && !current.isEmpty() && rangedWeapon(stack) !== rangedWeapon(current)) {
      var index = bot.spareWeaponSlot == null ? freePackSlot(p) : bot.spareWeaponSlot
      if (index < 0 || !dropStack(p, spareWeapon(bot))) return false
      bot.spareWeaponSlot = index
      p.getInventory().setItem(index, stack.split(1))
      p.getInventory().setChanged()
    } else {
      if (slot === EquipmentSlot.MAINHAND) stopRanged(bot)
      if (!dropStack(p, current)) return false
      p.setItemSlot(slot, stack.split(1))
    }
    return true
  }

  function carriedRanged(bot) {
    var held = bot.player.getMainHandItem()
    if (rangedWeapon(held)) return held
    var spare = spareWeapon(bot)
    return rangedWeapon(spare) ? spare : ItemStack.EMPTY
  }

  function chargedCrossbow(stack) {
    return stack.getItem() instanceof CrossbowItem && CrossbowItem.isCharged(stack)
  }

  function readyRanged(p, stack) {
    return !stack.isEmpty() && (chargedCrossbow(stack) || !p.getProjectile(stack).isEmpty())
  }

  function supportsAmmo(ranged, stack) {
    return !ranged.isEmpty() && ranged.getItem().getAllSupportedProjectiles(ranged).test(stack)
  }

  function arrow(stack) {
    return stack.getItem() instanceof ArrowItem || stack['is(net.minecraft.tags.TagKey)'](ItemTags.ARROWS)
  }

  function ammunition(bot, stack) {
    return !stack.isEmpty() && (arrow(stack) || supportsAmmo(carriedRanged(bot), stack))
  }

  function canStash(p, stack) {
    var inventory = p.getInventory()
    for (var i = 1; i < 36; i++) {
      var stored = inventory.getItem(i)
      if (stored.isEmpty() || (stored.getCount() < stored.getMaxStackSize()
        && ItemStack.isSameItemSameComponents(stored, stack))) return true
    }
    return false
  }

  function needsAmmo(bot, stack) {
    var ranged = carriedRanged(bot)
    return supportsAmmo(ranged, stack) && !readyRanged(bot.player, ranged) && canStash(bot.player, stack)
  }

  function owned(p) {
    return ownedPlayers[String(p.getGameProfile().getId())] === p
  }

  // Keep vanilla pickup from collecting rejected drops again every few ticks.
  // The controller handles bot pickup; human players retain normal pickup.
  ItemEvents.canPickUp(function (event) {
    if (owned(event.player)) event.cancel()
  })

  function allowedDrop(p, entity) {
    return entity.isAlive() && !entity.hasPickUpDelay()
      && (entity.getTarget() == null || entity.getTarget().equals(p.getGameProfile().getId()))
  }

  function allowedArrow(p, entity) {
    if (!entity.isAlive() || entity.level !== p.level || entity.pickup !== ArrowPickup.ALLOWED
      || entity.shakeTime > 0 || entity.getOwner() !== p
      || p.distanceToEntitySqr(entity) > 576 || !p.hasLineOfSight(entity)) return false
    var stack = entity.getPickupItemStackOrigin()
    if (stack.isEmpty() || !arrow(stack)) return false
    // AbstractArrow exposes its lodged state through its save data in 1.21.1.
    var data = new CompoundTag()
    entity.addAdditionalSaveData(data)
    return data.getBoolean('inGround')
  }

  function allowedLoot(p, entity) {
    return entity instanceof AbstractArrow ? allowedArrow(p, entity) : allowedDrop(p, entity)
  }

  function lootStack(entity) {
    return entity instanceof AbstractArrow ? entity.getPickupItemStackOrigin() : entity.getItem()
  }

  function wantsLoot(bot, entity) {
    var p = bot.player, stack = lootStack(entity)
    var slot = entity instanceof AbstractArrow ? null : gearSlot(stack)
    if (slot != null) return isUpgrade(bot, stack, slot)
    return (!(entity instanceof AbstractArrow) && food(p, stack) != null && foodCount(p) < 32)
      || (ammunition(bot, stack) && canStash(p, stack))
  }

  function dropStack(p, stack) {
    if (stack.isEmpty()) return true
    var dropped = p.drop(stack.copy(), false)
    if (dropped == null) return false
    dropped.setPickUpDelay(40)
    stack.setCount(0)
    return true
  }

  // Reserve inventory slot zero for the weapon. Never overwrite another stack.
  function stash(p, stack) {
    var inventory = p.getInventory()
    for (var i = 1; i < 36 && !stack.isEmpty(); i++) {
      var old = inventory.getItem(i)
      if (old.isEmpty() || !ItemStack.isSameItemSameComponents(old, stack)) continue
      var amount = Math.min(stack.getCount(), Math.max(0, old.getMaxStackSize() - old.getCount()))
      old.grow(amount)
      stack.shrink(amount)
    }
    for (var j = 1; j < 36 && !stack.isEmpty(); j++) {
      if (!inventory.getItem(j).isEmpty()) continue
      inventory.setItem(j, stack.split(Math.min(stack.getCount(), stack.getMaxStackSize())))
    }
    inventory.setChanged()
  }

  function foodCount(p) {
    var count = 0
    for (var i = 1; i < 36; i++) {
      var stack = p.getInventory().getItem(i)
      if (food(p, stack) != null) count += stack.getCount()
    }
    return count
  }

  function hasFood(p) {
    return foodCount(p) > 5 || food(p, p.getMainHandItem()) != null
      || food(p, p.getItemBySlot(EquipmentSlot.OFFHAND)) != null
  }

  function inventoryGear(bot) {
    var p = bot.player
    var inventory = p.getInventory()
    var held = p.getMainHandItem()
    var previousSpare = spareWeapon(bot)
    bot.spareWeaponSlot = null
    if (!held.isEmpty() && !weapon(held)) {
      if (food(p, held) != null || arrow(held)
        || (rangedWeapon(previousSpare) && supportsAmmo(previousSpare, held))) stash(p, held)
      dropStack(p, held)
    }
    for (var i = 1; i < 36; i++) {
      var stack = inventory.getItem(i)
      var slot = gearSlot(stack)
      if (slot == null) continue
      if (slot === EquipmentSlot.MAINHAND && !p.getMainHandItem().isEmpty()
        && rangedWeapon(stack) !== rangedWeapon(p.getMainHandItem()) && bot.spareWeaponSlot == null) {
        bot.spareWeaponSlot = i
        continue
      }
      if (isUpgrade(bot, stack, slot) && !equipUpgrade(bot, stack, slot)) continue
      dropStack(p, stack)
    }
    inventory.setChanged()
  }

  function gather(bot) {
    var p = bot.player
    inventoryGear(bot)
    var bounds = p.getBoundingBox().inflate(24)
    var drops = p.level.getEntitiesOfClass(ItemEntity, bounds, function (e) {
      return allowedDrop(p, e) && p.distanceToEntitySqr(e) <= 576 && p.hasLineOfSight(e)
    })
    var arrows = p.level.getEntitiesOfClass(AbstractArrow, bounds, function (e) { return allowedArrow(p, e) })
    var dropCount = drops.size()
    var lootCount = dropCount + arrows.size()
    var nearest = 577
    var nearestFood = 577
    var nearestGear = 577
    bot.loot = null
    bot.foodLoot = null
    bot.gearLoot = null
    var storedFood = foodCount(p)
    for (var i = 0; i < lootCount; i++) {
      var shotArrow = i >= dropCount
      var entity = shotArrow ? arrows.get(i - dropCount) : drops.get(i)
      if (bot.skippedGear != null && bot.age < bot.skipGearUntil && entity.getId() === bot.skippedGear.getId()) continue
      var stack = lootStack(entity)
      var slot = shotArrow ? null : gearSlot(stack)
      if (slot != null && !isUpgrade(bot, stack, slot)) continue
      var edible = !shotArrow && food(p, stack) != null && storedFood < 32
      var ammo = slot == null && ammunition(bot, stack) && canStash(p, stack)
      if (slot == null && !edible && !ammo) continue
      var distance = p.distanceToEntitySqr(entity)
      if (distance <= 2.25) {
        if (shotArrow) {
          entity.playerTouch(p)
          continue
        }
        if (slot != null) {
          if (!equipUpgrade(bot, stack, slot)) continue
        } else {
          stash(p, stack)
          if (edible) storedFood = foodCount(p)
        }
        if (stack.isEmpty()) entity.discard()
        else entity.setItem(stack)
      } else if (distance < nearest) {
        nearest = distance
        bot.loot = entity
      }
      if (distance > 2.25 && distance < nearestGear && (slot != null || (ammo && needsAmmo(bot, stack)))) {
        nearestGear = distance
        bot.gearLoot = entity
      }
      if (edible && entity.isAlive() && !stack.isEmpty() && distance > 2.25 && distance < nearestFood) {
        nearestFood = distance
        bot.foodLoot = entity
      }
    }
    if (!hasFood(p) && bot.foodLoot != null) bot.loot = bot.foodLoot
  }

  function seekGear(bot) {
    var p = bot.player, gear = bot.gearLoot
    if (gear == null || !allowedLoot(p, gear)) return false
    var stack = lootStack(gear)
    var slot = gear instanceof AbstractArrow ? null : gearSlot(stack)
    if (slot == null ? !needsAmmo(bot, stack) : !isUpgrade(bot, stack, slot)) return false
    if (bot.gearGoal !== gear) {
      bot.gearGoal = gear
      bot.gearUntil = bot.age + 160
      bot.route = null
      bot.routeRetry = 0
    }
    if (bot.age >= bot.gearUntil) {
      bot.skippedGear = gear
      bot.skipGearUntil = bot.age + 200
      if (bot.loot === gear) bot.loot = null
      bot.gearLoot = null
      bot.gearGoal = null
      return false
    }
    if (p.distanceToEntitySqr(gear) > 2.25) walkToEntity(bot, gear, 1)
    bot.activity = 'foraging'
    return true
  }

  function unopened(bot, container) {
    var openers = container.getActualOpeners()
    return openers == null || !openers.contains(bot.player.getGameProfile().getId())
  }

  function findLootr(bot) {
    var p = bot.player, level = p.level, chunks = level.getChunkSource()
    var x = p.getX(), z = p.getZ(), best = null, nearest = 576
    function consider(container) {
      var pos = container.getInfoPos()
      var distance = pos.distToCenterSqr(x, p.getY(), z)
      if (distance > nearest || container.getInfoContainerSize() <= 1 || !level.mayInteract(p, pos)) return
      var key = container.getInfoKey()
      if (bot.lootrSkips[key] != null || !unopened(bot, container)) return
      nearest = distance
      best = { container: container, key: key, level: level, until: bot.age + 400 }
    }
    for (var cx = Math.floor((x - 24) / 16); cx <= Math.floor((x + 24) / 16); cx++) {
      for (var cz = Math.floor((z - 24) / 16); cz <= Math.floor((z + 24) / 16); cz++) {
        var chunk = chunks.getChunkNow(cx, cz)
        if (chunk == null) continue
        var entities = chunk.getBlockEntities().values().iterator()
        while (entities.hasNext()) {
          var entity = entities.next()
          if (entity instanceof LootrBlock) consider(entity)
        }
      }
    }
    var carts = level.getEntitiesOfClass(LootrCart, p.getBoundingBox().inflate(24))
    for (var i = 0; i < carts.size(); i++) consider(carts.get(i))
    return best
  }

  function takeLootrItems(bot, menu, key) {
    var p = bot.player
    // Take gear first so compatible ammunition is recognized regardless of slot order.
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < menu.slots.size(); i++) {
        var slot = menu.slots.get(i)
        if (!(slot.container instanceof LootrInventory) || String(slot.container.getInfo().getInfoKey()) !== key) continue
        var stack = slot.getItem()
        if (stack.isEmpty() || !slot.mayPickup(p)) continue
        var equipment = gearSlot(stack)
        if (pass === 0) {
          if (equipment == null || !isUpgrade(bot, stack, equipment)) continue
        } else if (equipment != null || !canStash(p, stack)
          || (!ammunition(bot, stack) && (food(p, stack) == null || foodCount(p) >= 32))) continue
        var taken = slot.safeTake(equipment == null ? stack.getCount() : 1, stack.getCount(), p)
        if (taken.isEmpty()) continue
        try {
          if (equipment != null) equipUpgrade(bot, taken, equipment)
          else stash(p, taken)
        } finally {
          if (!taken.isEmpty()) slot.safeInsert(taken)
        }
      }
    }
  }

  function seekLootr(bot) {
    var p = bot.player
    if (LootrBlock == null || bot.danger != null || p.hasContainerOpen()) return false
    if (bot.target != null && bot.target !== bot.huntTarget) return false
    if (p.isUsingItem() && bot.rangedTarget == null) return false
    if (bot.needsFood && bot.foodLoot != null && allowedDrop(p, bot.foodLoot)) return false
    if (bot.lootr == null) {
      if (bot.age < (bot.nextLootrScan || 0)) return false
      if (lootrScanBudget <= 0) {
        // Let a queued scan finish before choosing new prey.
        if (!bot.needsFood || bot.huntTarget != null) return false
        bot.activity = 'looking for loot'
        return true
      }
      lootrScanBudget--
      bot.nextLootrScan = bot.age + 60
      if (bot.lootrSkips == null) bot.lootrSkips = {}
      Object.keys(bot.lootrSkips).forEach(function (key) {
        if (bot.age >= bot.lootrSkips[key]) delete bot.lootrSkips[key]
      })
      bot.lootr = findLootr(bot)
      if (bot.lootr == null) return false
      bot.route = null
      bot.gateRoute = null
      bot.routeRetry = 0
    }
    var goal = bot.lootr, container = goal.container, pos = container.getInfoPos()
    var cart = container instanceof LootrCart
    if (goal.level !== p.level || container.isRemoved() || !p.level.hasChunkAt(pos)
      || bot.age >= goal.until || !p.level.mayInteract(p, pos)) {
      bot.lootrSkips[goal.key] = bot.age + 600
      bot.lootr = null
      return false
    }
    var hit = null, reachable = false
    stopRanged(bot)
    if (cart) reachable = p['canInteractWithEntity(net.minecraft.world.entity.Entity,double)'](container, 0)
      && p.hasLineOfSight(container)
    else if (p.canInteractWithBlock(pos, 0)) {
      hit = p.level.clip(new ClipContext(p.getEyePosition(), pos.getCenter(), ClipBlock.OUTLINE, ClipFluid.NONE, p))
      reachable = String(hit.getType()) === 'BLOCK' && hit.getBlockPos().equals(pos)
    }
    if (!reachable) {
      walkTo(bot, pos.getX() + 0.5, pos.getZ() + 0.5, 0.9, pos.getY())
      bot.activity = 'approaching Lootr container'
      return true
    }
    bot.lootr = null
    bot.route = null
    bot.nextLootrScan = bot.age + 1
    if (!unopened(bot, container)) return false
    bot.lootrSkips[goal.key] = bot.age + 600
    bot.activity = 'looting'
    try {
      if (cart) p.interactOn(container, Hand.MAIN_HAND)
      else p.gameMode.useItemOn(p, p.level, p.getMainHandItem(), Hand.MAIN_HAND, hit)
      if (p.hasContainerOpen() && p.containerMenu.stillValid(p)) {
        takeLootrItems(bot, p.containerMenu, String(goal.key))
      }
    } finally {
      if (p.hasContainerOpen()) p.closeMenu()
    }
    return true
  }

  function stopRanged(bot) {
    if (bot.rangedTarget == null) return
    var p = bot.player
    if (p.isUsingItem() && p.getUsedItemHand() === Hand.MAIN_HAND) p.stopUsingItem()
    bot.rangedTarget = null
  }

  function swapWeapon(bot, spare) {
    var p = bot.player
    var held = p.getMainHandItem()
    stopRanged(bot)
    var inventory = p.getInventory()
    p.setItemSlot(EquipmentSlot.MAINHAND, spare)
    inventory.setItem(bot.spareWeaponSlot, held)
    inventory.setChanged()
    if (held.isEmpty()) bot.spareWeaponSlot = null
  }

  function chooseRanged(bot, distance, canShoot) {
    var p = bot.player
    var held = p.getMainHandItem()
    var spare = spareWeapon(bot)
    var heldRanged = rangedWeapon(held)
    var spareRanged = rangedWeapon(spare)
    var ranged = heldRanged ? held : (spareRanged ? spare : ItemStack.EMPTY)
    var hasMelee = (!held.isEmpty() && !heldRanged) || (!spare.isEmpty() && !spareRanged)
    if (canShoot && distance <= RANGED_RANGE_SQUARED && (distance > MELEE_RANGE_SQUARED || !hasMelee)
      && readyRanged(p, ranged)) {
      if (!heldRanged) swapWeapon(bot, ranged)
      return true
    }
    if (!spare.isEmpty() && (held.isEmpty() || (heldRanged && !spareRanged))) swapWeapon(bot, spare)
    return false
  }

  function useRanged(bot, target) {
    var p = bot.player
    var held = p.getMainHandItem()
    // The player tick can submerge the bot after it chooses an attack.
    if (p.isUnderWater() || !rangedWeapon(held) || !readyRanged(p, held)) {
      stopRanged(bot)
      return
    }
    var crossbow = held.getItem() instanceof CrossbowItem
    var aligned = Math.abs(angleDelta(bot.lookYaw, p.getYaw())) <= 2
      && Math.abs(bot.lookPitch - p.getPitch()) <= 2
    if (bot.rangedTarget != null) {
      if (p.isUsingItem() && p.getUsedItemHand() === Hand.MAIN_HAND) {
        var charge = crossbow ? CrossbowItem.getChargeDuration(held, p) : 20
        if (p.getTicksUsingItem() >= charge && (crossbow || aligned)) {
          p.releaseUsingItem()
          bot.rangedTarget = null
          if (!crossbow) bot.nextRangedUse = bot.age + 8
        }
        return
      }
      bot.rangedTarget = null
    }
    if (p.isUsingItem() || bot.age < (bot.nextRangedUse || 0)
      || (chargedCrossbow(held) && !aligned)) return
    var result = held.use(p.level, p, Hand.MAIN_HAND)
    p.setItemSlot(EquipmentSlot.MAINHAND, result.getObject())
    if (p.isUsingItem() && p.getUsedItemHand() === Hand.MAIN_HAND) bot.rangedTarget = target
    else bot.nextRangedUse = bot.age + 8
  }

  function threat(bot, e) {
    var p = bot.player
    if (!(e instanceof LivingEntity) || !e.isAlive() || e.isSpectator() || e.level !== p.level || e.isOnSameTeam(p)) return false
    if (e === p.getLastHurtByMob()) return true
    if (e instanceof TamableAnimal && e.isTame()) return false
    if (String(BuiltInRegistries.ENTITY_TYPE.getKey(e.getEntityType())).indexOf('cobblemon:') === 0) return false
    return e instanceof Enemy || e === p.getLastHurtByMob()
  }

  function scanDanger(bot) {
    var p = bot.player
    var mobs = p.level.getEntitiesOfClass(LivingEntity, p.getBoundingBox().inflate(16), function (e) {
      return threat(bot, e) && p.distanceToEntitySqr(e) <= 256
    })
    bot.danger = null
    var nearest = 257, nearestWitch = 257, witch = null
    for (var i = 0; i < mobs.size(); i++) {
      var mob = mobs.get(i)
      var distance = p.distanceToEntitySqr(mob)
      if (distance < nearest) { nearest = distance; bot.danger = mob }
      // A witch can target the bot outside its normal 12-block combat search.
      if (mob instanceof Witch && distance < nearestWitch && mob.getTarget() === p && retaliationTarget(bot, mob)) {
        witch = mob
        nearestWitch = distance
      }
    }
    if (witch != null && bot.retaliation == null) {
      bot.retaliation = witch
      bot.huntTarget = null
      bot.route = null
      bot.gateRoute = null
      bot.routeRetry = 0
    }
  }

  function finishMeal(bot) {
    var p = bot.player
    p.stopUsingItem()
    var remainder = p.getItemBySlot(EquipmentSlot.OFFHAND)
    stash(p, remainder)
    dropStack(p, remainder)
    p.setItemSlot(EquipmentSlot.OFFHAND, remainder.copyWithCount(0))
    bot.eating = false
    bot.nextEat = bot.age + 20
  }

  function tryMeal(bot) {
    var p = bot.player
    if (bot.age < (bot.nextEat || 0) || bot.safeTicks < 40 || p.isUsingItem() || p.isSleeping()) return false
    // Recheck at the actual use boundary, including threats that appeared
    // between the slower general AI scans.
    scanDanger(bot)
    if (bot.danger != null) { bot.safeTicks = 0; return false }
    var inventory = p.getInventory()
    for (var i = 1; i < 36; i++) {
      var stack = inventory.getItem(i)
      var properties = food(p, stack)
      if (properties == null || !p.canEat(properties.canAlwaysEat())) continue
      var hurt = p.getHealth() < p.getMaxHealth()
      if (p.getFoodData().getFoodLevel() > 16 && !hurt) continue
      // Keep existing offhand equipment in real inventory, so death or logout
      // cannot strand a hidden stack in the controller while a meal is active.
      var previousOffhand = p.getItemBySlot(EquipmentSlot.OFFHAND)
      stash(p, previousOffhand)
      dropStack(p, previousOffhand)
      p.setItemSlot(EquipmentSlot.OFFHAND, stack.split(1))
      var result = p.getItemBySlot(EquipmentSlot.OFFHAND).use(p.level, p, Hand.OFF_HAND)
      p.setItemSlot(EquipmentSlot.OFFHAND, result.getObject())
      inventory.setChanged()
      bot.eating = true
      if (!p.isUsingItem()) { finishMeal(bot); return false }
      return true
    }
    return false
  }

  function face(bot, x, y, z) {
    var p = bot.player
    var dx = x - p.getX()
    var dz = z - p.getZ()
    var dy = y - p.getEyeY()
    bot.lookYaw = Math.atan2(-dx, dz) * 180 / Math.PI
    bot.lookPitch = -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 180 / Math.PI
  }

  function walkTo(bot, x, z, speed, y) {
    bot.moveX = x
    bot.moveZ = z
    bot.moveSpeed = speed
    bot.moveY = y == null ? null : y
  }

  function walkToEntity(bot, entity, speed) {
    bot.moveEntity = entity
    var y = entity.getY()
    // Only elevated goals need a floor. Ignore ordinary item bobbing and swimming.
    var floor = y > bot.player.getY() + 1.05 && !entity.isUnderWater() ? Math.floor(y) : null
    walkTo(bot, entity.getX(), entity.getZ(), speed, floor)
  }

  function strollGoal(bot) {
    var p = bot.player, random = p.getRandom()
    var x = p.getX(), z = p.getZ(), last = bot.lastPassage
    var leavingDoor = last != null && last.pos.distToCenterSqr(x, p.getY(), z) <= 9
    var candidates = []
    for (var i = 0; i < 8; i++) {
      var angle = random.nextDouble() * Math.PI * 2
      var radius = (0.7 + random.nextDouble() * 0.3) * bot.radius
      if (leavingDoor && (last.alongX ? Math.cos(angle) : Math.sin(angle)) * last.side > 0) angle += Math.PI
      candidates.push({ x: x + Math.cos(angle) * radius, z: z + Math.sin(angle) * radius, radius: radius })
    }
    candidates.sort(function (a, b) { return b.radius - a.radius })
    // In a narrow hall all eight random rays can hit walls. Try straight
    // along each block axis too, starting with the current heading.
    var heading = Math.round(p.getYaw() / 90)
    var turns = [0, 1, -1, 2]
    // Shorter steps keep a bend or dead end inside the search radius.
    for (var step = bot.radius; step >= 1; step = Math.floor(step / 2)) {
      for (var j = 0; j < turns.length; j++) {
        var yaw = (heading + turns[j]) * Math.PI / 2
        var dx = Math.round(-Math.sin(yaw)), dz = Math.round(Math.cos(yaw))
        if (leavingDoor && (last.alongX ? dx : dz) * last.side > 0) continue
        candidates.push({ x: x + dx * step, z: z + dz * step })
      }
      if (step <= 2) break
    }
    var detour = null
    for (var k = 0; k < candidates.length; k++) {
      var point = candidates[k]
      if (standingY(p, point.x, point.z, p.getY(), null, null, true) == null) continue
      if (clearSegment(p, point.x, point.z, 8, null, true)) return point
      if (detour == null) detour = point
    }
    return detour
  }

  // Look for a break in a wall alongside the walk. Sample the player's full
  // width above carpet, then check actual footing before committing to a turn.
  function sideOpening(bot) {
    var p = bot.player, level = p.level
    var x = p.getX(), z = p.getZ()
    var dx = bot.goal.x - x, dz = bot.goal.z - z
    var alongX = Math.abs(dx) > Math.abs(dz)
    var fx = alongX ? (dx > 0 ? 1 : -1) : 0
    var fz = alongX ? 0 : (dz > 0 ? 1 : -1)
    var box = p.getBoundingBox()
    function clearAt(cx, cz) {
      return level.hasChunkAt(BlockPos.containing(cx, p.getY(), cz))
        && level.noCollision(p, box.move(cx - x, 0.1, cz - z))
    }
    for (var side = -1; side <= 1; side += 2) {
      var sx = fz * side, sz = fx * side
      var wallX = Math.floor(x) + 0.5 + fx
      var wallZ = Math.floor(z) + 0.5 + fz
      for (var depth = 1; depth <= 2; depth++) {
        var edgeX = wallX + sx * depth, edgeZ = wallZ + sz * depth
        if (clearAt(edgeX - fx, edgeZ - fz)) continue
        if (!clearAt(edgeX, edgeZ)) break
        var width = 1
        while (width < 3 && clearAt(edgeX + fx * width, edgeZ + fz * width)) width++
        var turnX = alongX ? wallX + fx * (width - 1) / 2 : x
        var turnZ = alongX ? z : wallZ + fz * (width - 1) / 2
        if (!clearSegment(p, turnX, turnZ, 3)) break
        var y = p.getY(), distance = 0
        for (var step = 1; step <= Math.min(5, bot.radius); step++) {
          y = standingY(p, turnX + sx * step, turnZ + sz * step, y, null, p.getY())
          if (y == null) break
          distance = step
        }
        if (distance <= depth) break
        return { x: turnX + sx * distance, z: turnZ + sz * distance, turn: { x: turnX, z: turnZ } }
      }
    }
    return null
  }

  function stroll(bot) {
    var p = bot.player
    var random = p.getRandom()
    // Finish the crossing even if the arrival radius includes the threshold.
    var passage = bot.passage
    if (passage != null && !passage.crossed && (bot.goal == null
      || Math.hypot(bot.goal.x - p.getX(), bot.goal.z - p.getZ()) < 1)) {
      var exit = -passage.side * 1.15
      walkTo(bot, passage.x + (passage.alongX ? exit : 0), passage.z + (passage.alongX ? 0 : exit), 0.65)
      return
    }
    if (bot.goal != null && bot.age >= bot.nextDecision) bot.goal = null
    if (bot.goal == null && bot.age >= bot.nextDecision) {
      if (random.nextFloat() < 0.08) {
        bot.nextDecision = bot.age + 40 + random.nextInt(40)
        bot.idleYaw = random.nextFloat() * 360 - 180
        bot.idlePitch = random.nextFloat() * 40 - 20
      } else {
        bot.goal = strollGoal(bot)
        if (bot.goal != null) bot.goal.explore = true
        bot.nextDecision = bot.age + (bot.goal == null ? 20 : 400)
      }
    }
    if (bot.goal != null) {
      if (bot.goal.explore && bot.age % 4 === 0 && p.onGround() && bot.route == null
        && bot.gateRoute == null && passage == null && bot.ladder == null && bot.radius >= 3) {
        var opening = sideOpening(bot)
        if (opening != null) {
          bot.goal = opening
          bot.nextDecision = bot.age + 400
        }
      }
      var turn = bot.goal.turn
      if (turn != null) {
        var remaining = Math.hypot(turn.x - p.getX(), turn.z - p.getZ())
        if (remaining > 0.13) {
          walkTo(bot, turn.x, turn.z, Math.min(0.95, Math.max(0.15, remaining * 0.85)))
          return
        }
        bot.goal.turn = null
      }
      var dx = bot.goal.x - p.getX()
      var dz = bot.goal.z - p.getZ()
      if (dx * dx + dz * dz < 1) { bot.goal = null; bot.nextDecision = bot.age + 5 }
      else walkTo(bot, bot.goal.x, bot.goal.z, 0.95)
    } else if (bot.idleYaw != null) {
      bot.lookYaw = bot.idleYaw
      bot.lookPitch = bot.idlePitch
    }
  }

  function angleDelta(target, current) {
    return ((target - current) % 360 + 540) % 360 - 180
  }

  function isWater(fluid) {
    return fluid['is(net.minecraft.tags.TagKey)'](FluidTags.WATER)
  }

  function waterOnly(level, bounds) {
    for (var x = Math.floor(bounds.minX); x < Math.ceil(bounds.maxX); x++) {
      for (var y = Math.floor(bounds.minY); y < Math.ceil(bounds.maxY); y++) {
        for (var z = Math.floor(bounds.minZ); z < Math.ceil(bounds.maxZ); z++) {
          var pos = BlockPos.containing(x, y, z)
          if (!level.hasChunkAt(pos)) return false
          var fluid = level.getBlockState(pos).getFluidState()
          if (!fluid.isEmpty() && !isWater(fluid)) return false
        }
      }
    }
    return true
  }

  // Resolve a standing height from the support's real shape, including slabs
  // and snow layers. Use the complete player hitbox, not feet/head air checks.
  function standingY(p, x, z, fromY, targetLevel, dropOriginY, allowWater) {
    var level = targetLevel == null ? p.level : targetLevel
    var dropFrom = dropOriginY == null ? fromY : dropOriginY
    var bestY = null, bestDifference = 100
    var box = p.getBoundingBox()
    var border = level.getWorldBorder()
    var seenHeights = {}
    // Sample all support blocks touched by the feet. The leading edge of the
    // hitbox can hit a snow layer/slab/step before its center enters that block.
    for (var sx = Math.floor(x + box.minX - p.getX() + 0.00001); sx <= Math.floor(x + box.maxX - p.getX() - 0.00001); sx++) {
    for (var sz = Math.floor(z + box.minZ - p.getZ() + 0.00001); sz <= Math.floor(z + box.maxZ - p.getZ() - 0.00001); sz++) {
    for (var by = Math.floor(fromY) + 1; by >= Math.floor(fromY - MAX_DROP) - 1; by--) {
      var support = BlockPos.containing(sx, by, sz)
      if (!level.isInWorldBounds(support) || !level.hasChunkAt(support)) continue
      var block = level.getBlockState(support)
      var fluid = block.getFluidState()
      var y = by
      if (!fluid.isEmpty()) {
        if (!allowWater || !isWater(fluid)) continue
        y += Math.max(0.05, fluid.getHeight(level, support) - 0.08)
      } else {
        var shape = block.getCollisionShape(level, support)
        if (shape.isEmpty()) continue
        y += shape.max(Axis.Y)
      }
      if (y - fromY > 1.05 || fromY - y > MAX_DROP + 0.00001 || dropFrom - y > MAX_DROP + 0.00001) continue
      if (seenHeights[String(y)]) continue
      seenHeights[String(y)] = true
      var bounds = box.move(x - p.getX(), y - p.getY(), z - p.getZ())
      if (bounds.minX < border.getMinX() || bounds.maxX > border.getMaxX()
        || bounds.minZ < border.getMinZ() || bounds.maxZ > border.getMaxZ()) continue
      if (!level.hasChunkAt(BlockPos.containing(bounds.minX, y, bounds.minZ))
        || !level.hasChunkAt(BlockPos.containing(bounds.maxX, y, bounds.maxZ))) continue
      if (level.containsAnyLiquid(bounds) && (!allowWater || !waterOnly(level, bounds))) continue
      if (!level.noCollision(p, bounds)) {
        // While stepping off a ledge, the trailing half of the hitbox still
        // overlaps the upper block. Cross at the current height, then let
        // gravity lower the player once the entire hitbox clears the edge.
        if (y < fromY - 0.05 && fromY - y <= MAX_DROP + 0.00001
          && level.noCollision(p, box.move(x - p.getX(), fromY - p.getY(), z - p.getZ()))) return fromY
        continue
      }
      var difference = Math.abs(y - fromY)
      if (difference < 0.00001) return y
      if (difference < bestDifference) { bestDifference = difference; bestY = y }
    }
    }
    }
    return bestY
  }

  function clearSegment(p, x, z, distance, goalY, allowWater) {
    var dx = x - p.getX(), dz = z - p.getZ()
    var length = Math.sqrt(dx * dx + dz * dz)
    if (length < 0.05) return goalY == null || Math.abs(p.getY() - goalY) <= 0.75
    var reach = Math.min(length, distance)
    var steps = Math.max(1, Math.ceil(reach / 0.4))
    var height = p.getY()
    for (var i = 1; i <= steps; i++) {
      height = standingY(p, p.getX() + dx / length * reach * i / steps,
        p.getZ() + dz / length * reach * i / steps, height, null, p.getY(), allowWater)
      if (height == null) return false
    }
    return goalY == null || (reach >= length && Math.abs(height - goalY) <= 0.75)
  }

  function strafe(bot) {
    var p = bot.player
    if (!p.onGround() || p.isInWater() || Math.abs(angleDelta(bot.lookYaw, p.getYaw())) > 25) return
    if (bot.age >= (bot.nextStrafe || 0)) {
      bot.strafeSide = bot.strafeSide == null ? (p.getRandom().nextBoolean() ? 1 : -1) : -bot.strafeSide
      bot.nextStrafe = bot.age + 18 + p.getRandom().nextInt(13)
    }
    var yaw = p.getYaw() * Math.PI / 180
    var dx = 0.65 * Math.cos(yaw), dz = 0.65 * Math.sin(yaw)
    var side = bot.strafeSide
    for (var i = 0; i < 2; i++, side = -side) {
      var x = p.getX() + side * dx, z = p.getZ() + side * dz
      var y = standingY(p, x, z, p.getY())
      if (y == null || Math.abs(y - p.getY()) > 0.2 || !clearSegment(p, x, z, 0.65)) continue
      bot.strafeSide = side
      p.xxa = side * 0.55
      return
    }
  }

  function useBlock(p, pos) {
    if (!p.level.mayInteract(p, pos)) return
    var hit = new BlockHit(pos.getCenter(), Direction.UP, pos, false)
    p.gameMode.useItemOn(p, p.level, ItemStack.EMPTY, Hand.MAIN_HAND, hit)
  }

  function closePassage(bot) {
    var passage = bot.passage
    if (passage == null || !passage.crossed) return
    var level = passage.level, pos = passage.pos, p = bot.player
    if (!passage.opened || p.level !== level || !level.hasChunkAt(pos) || passage.state !== level.getBlockState(pos)
      || pos.distToCenterSqr(p.getX(), p.getY(), p.getZ()) > 9) {
      bot.passage = null
      return
    }
    var box = new AABB(pos).expandTowards(0, 1, 0)
    if (!level.getEntitiesOfClass(LivingEntity, box, function (e) { return e.isAlive() }).isEmpty()) return
    useBlock(p, pos)
    bot.passage = null
  }

  function updatePassage(bot) {
    var passage = bot.passage
    if (passage == null) return null
    var p = bot.player
    if (passage.side == null || p.level !== passage.level || !p.level.hasChunkAt(passage.pos)
      || passage.state !== p.level.getBlockState(passage.pos)) {
      bot.passage = null
      return null
    }
    var forward = (passage.alongX ? p.getX() - passage.x : p.getZ() - passage.z) * passage.side
    if (passage.aligned && forward <= -0.9) {
      if (!passage.crossed) {
        passage.crossed = true
        passage.rememberUntil = bot.age + 200
        bot.lastPassage = passage
        bot.route = null
        bot.gateRoute = null
        bot.routeRetry = 0
      }
    }
    if (passage.crossed) {
      closePassage(bot)
      return null
    }
    if (bot.age >= passage.until) {
      // An interrupted or obstructed crossing must not become a close/open loop.
      bot.skipPassage = { level: p.level, pos: passage.pos, until: bot.age + 200 }
      bot.passage = null
      bot.route = null
      return null
    }
    var lateral = passage.alongX ? p.getZ() - passage.z : p.getX() - passage.x
    if (Math.abs(lateral) <= 0.09 && forward <= 1.25) passage.aligned = true
    return passage
  }

  // Return true only when this waypoint would undo a completed crossing.
  function openPassage(bot, x, z) {
    var p = bot.player
    if (bot.passage != null && !bot.passage.crossed) return
    var dx = x - p.getX(), dz = z - p.getZ()
    var distance = Math.sqrt(dx * dx + dz * dz)
    var reach = Math.min(distance, 1.65)
    for (var d = 0.25; d <= reach + 0.2; d += 0.25) {
      var pos = BlockPos.containing(p.getX() + dx * d / distance, p.getY() + 0.15, p.getZ() + dz * d / distance)
      if (!p.level.hasChunkAt(pos)) return
      var state = p.level.getBlockState(pos), block = state.getBlock()
      if (!(block instanceof DoorBlock) && !(block instanceof GateBlock)) continue
      var open = block instanceof DoorBlock ? DoorBlock.OPEN : GateBlock.OPEN
      if (block instanceof DoorBlock && state.getValue(DoorBlock.HALF) === DoubleBlockHalf.UPPER) {
        pos = pos.below()
        state = p.level.getBlockState(pos)
        if (state.getBlock() !== block) return
      }
      var skipped = bot.skipPassage
      if (skipped != null && skipped.level === p.level && bot.age < skipped.until && skipped.pos.equals(pos)) return
      var alongX = state.getValue(block instanceof DoorBlock ? DoorBlock.FACING : GateBlock.FACING).getAxis() === Axis.X
      var centerX = pos.getX() + 0.5, centerZ = pos.getZ() + 0.5
      var from = alongX ? p.getX() - centerX : p.getZ() - centerZ
      var toward = alongX ? x - centerX : z - centerZ
      var side = Math.abs(from) > 0.08 ? (from > 0 ? 1 : -1) : (toward > 0 ? -1 : 1)
      if (toward * side > 0.15) return
      // A path node in the doorway can point straight back through it after
      // replanning. Only reverse when the actual destination is across the door.
      var last = bot.lastPassage
      if (last != null && last.pos.equals(pos) && last.state.getBlock() === block && side === -last.side) {
        var goal = alongX ? bot.moveX - centerX : bot.moveZ - centerZ
        if (goal * last.side <= 0.5) return true
      }
      if (bot.passage != null || bot.age < (bot.nextPassageUse || 0)) return
      var opened = !state.getValue(open)
      if (opened) {
        bot.nextPassageUse = bot.age + 15
        useBlock(p, pos)
        state = p.level.getBlockState(pos)
        if (state.getBlock() !== block || !state.getValue(open)) return
      }
      // The open door leaf takes up one edge of the opening. Aim away from it.
      if (block instanceof DoorBlock) {
        var shape = state.getCollisionShape(p.level, pos)
        if (!shape.isEmpty()) {
          var bounds = shape.bounds()
          if (alongX) centerZ += bounds.maxZ <= 0.5 ? 0.13 : -0.13
          else centerX += bounds.maxX <= 0.5 ? 0.13 : -0.13
        }
      }
      bot.passage = { level: p.level, pos: pos, state: state, opened: opened, alongX: alongX,
        side: side, x: centerX, z: centerZ, until: bot.age + 120 }
      return
    }
  }

  function gateDetour(bot, x, z) {
    var p = bot.player
    var best = null, cost = Infinity
    var origin = BlockPos.containing(p.getX(), p.getY(), p.getZ())
    for (var dx = -4; dx <= 4; dx++) {
      for (var dz = -4; dz <= 4; dz++) {
        var pos = origin.offset(dx, 0, dz)
        if (!p.level.hasChunkAt(pos)) continue
        var state = p.level.getBlockState(pos)
        if (!(state.getBlock() instanceof GateBlock)) continue
        var gx = pos.getX() + 0.5, gz = pos.getZ() + 0.5
        var alongX = state.getValue(GateBlock.FACING).getAxis() === Axis.X
        var from = alongX ? p.getX() - gx : p.getZ() - gz
        var to = alongX ? x - gx : z - gz
        if (from * to >= 0 || Math.abs(from) < 0.35) continue
        var side = from > 0 ? 1 : -1
        var sx = alongX ? side : 0, sz = alongX ? 0 : side
        var approachX = gx + sx * 0.85, approachZ = gz + sz * 0.85
        var nextCost = Math.hypot(approachX - p.getX(), approachZ - p.getZ()) + Math.hypot(x - gx, z - gz)
        if (nextCost >= cost || !clearSegment(p, approachX, approachZ, 6)) continue
        best = { x: gx - sx * 1.15, z: gz - sz * 1.15, approachX: approachX, approachZ: approachZ,
          until: bot.age + 140, goalX: x, goalZ: z, level: p.level }
        cost = nextCost
      }
    }
    return best
  }

  function findRoute(bot) {
    var p = bot.player
    if (routeBudget <= 0 || bot.age < (bot.routeRetry || 0)) return null
    routeBudget--
    bot.routeRetry = bot.age + 20
    if (bot.navigationMob == null || bot.navigationLevel !== p.level) {
      // Vanilla's walk-node evaluator needs a Mob. This object is never added
      // to the world, ticked, tracked, or sent to clients: it only calculates
      // a path for the registered ServerPlayer that remains the visible bot.
      bot.navigationMob = EntityType.ZOMBIE.create(p.level)
      bot.navigationLevel = p.level
      bot.navigationMob.getNavigation().setMaxVisitedNodesMultiplier(2)
      bot.navigationMob.getNavigation().setCanOpenDoors(true)
    }
    var mob = bot.navigationMob
    mob.setPos(p.getX(), p.getY(), p.getZ())
    mob.setOnGround(p.onGround())
    var navigation = mob.getNavigation()
    navigation.setCanFloat(true)
    // This overload bounds the search to 64 blocks. PathNavigationRegion uses
    // getChunkNow, so its terrain reads do not force unloaded chunks to load.
    var path = navigation['createPath(net.minecraft.core.BlockPos,int,int)'](
      BlockPos.containing(bot.moveX, bot.moveY == null ? p.getY() : bot.moveY, bot.moveZ), 0, 64)
    if (path == null || path.getNodeCount() < 2) return null
    var points = []
    for (var i = 1; i < path.getNodeCount(); i++) {
      var node = path.getNode(i)
      points.push({ x: node.x + 0.5, y: node.y, z: node.z + 0.5 })
    }
    return { points: points, index: 0, goalX: bot.moveX, goalY: bot.moveY, goalZ: bot.moveZ, until: bot.age + 400 }
  }

  function ladderAt(level, pos) {
    if (!level.hasChunkAt(pos)) return false
    var block = level.getBlockState(pos)
    return block.getBlock() instanceof LadderBlock || block['is(net.minecraft.tags.TagKey)'](ladders)
  }

  function findLadder(bot) {
    var p = bot.player, level = p.level
    var feet = BlockPos.containing(p.getX(), p.getY(), p.getZ())
    var best = null, shortest = Infinity
    for (var dx = -6; dx <= 6; dx++) {
      for (var dz = -6; dz <= 6; dz++) {
        var pos = feet.offset(dx, 0, dz)
        if (!ladderAt(level, pos)) continue
        var x = pos.getX() + 0.5, z = pos.getZ() + 0.5
        var top = pos
        while (top.getY() < bot.moveY - 0.5 && ladderAt(level, top.above())) top = top.above()
        var y = top.getY() + 1
        if (y < bot.moveY - 1 || y <= p.getY() + 1) continue
        // Choose a supported landing beside the ladder, including side exits.
        for (var side = 0; side < 4; side++) {
          var exitX = x + [1, -1, 0, 0][side], exitZ = z + [0, 0, 1, -1][side]
          var height = standingY(p, exitX, exitZ, y)
          if (height == null || Math.abs(height - y) > 0.5) continue
          var length = Math.hypot(x - p.getX(), z - p.getZ()) + Math.hypot(exitX - bot.moveX, exitZ - bot.moveZ)
          if (length >= shortest) continue
          shortest = length
          best = { x: x, z: z, y: height, exitX: exitX, exitZ: exitZ, level: level,
            goalY: bot.moveY, until: bot.age + 200 + 10 * (y - pos.getY()) }
        }
      }
    }
    return best
  }

  function steerLadder(bot) {
    var p = bot.player, ladder = bot.ladder
    if (ladder != null && (ladder.level !== p.level || bot.age >= ladder.until
      || (p.onGround() && p.getY() >= ladder.y - 0.4)
      || (!ladder.climbing && (bot.moveSpeed <= 0 || bot.moveY !== ladder.goalY)))) {
      bot.ladder = null
      bot.route = null
      bot.routeRetry = 0
      bot.nextLadderScan = bot.age + 40
      return false
    }
    if (ladder == null) {
      if (bot.moveSpeed <= 0 || bot.moveY == null || bot.moveY <= p.getY() + 1.05
        || !p.onGround() || ladderScanBudget <= 0 || bot.age < (bot.nextLadderScan || 0)) return false
      ladderScanBudget--
      bot.nextLadderScan = bot.age + 40
      ladder = findLadder(bot)
      if (ladder == null) return false
      bot.ladder = ladder
      bot.route = null
      bot.routeRetry = 0
    }
    var feet = BlockPos.containing(p.getX(), p.getY(), p.getZ())
    var onLadder = Math.floor(ladder.x) === feet.getX() && Math.floor(ladder.z) === feet.getZ()
      && ladderAt(p.level, feet)
    if (!onLadder && !ladder.climbing) {
      walkTo(bot, ladder.x, ladder.z, 0.8)
      return false
    }
    if (!onLadder && p.getY() < ladder.y - 0.6) {
      bot.ladder = null
      return false
    }
    ladder.climbing = true
    bot.route = null
    bot.activity = 'climbing'
    face(bot, ladder.exitX, ladder.y + 1, ladder.exitZ)
    if (onLadder) {
      p.setJumping(true)
      // A common-tag ladder may lack native climbable physics.
      if (!p.onClimbable()) {
        var motion = p.getDeltaMovement()
        p.setDeltaMovement(new Vec3(motion.x * 0.5, 0.2, motion.z * 0.5))
      }
    }
    bot.moveSpeed = p.getY() >= ladder.y - 0.45 ? 0.85 : 0
    return true
  }

  function steer(bot) {
    var p = bot.player
    var last = bot.lastPassage
    if (last != null && (last.level !== p.level || bot.age >= last.rememberUntil)) {
      bot.lastPassage = null
    }
    var passage = updatePassage(bot)
    var climbing = steerLadder(bot)
    var move = bot.moveSpeed > 0
    var canPlan = p.onGround() || p.isInWater()
    if (move && !climbing) {
      if (bot.route != null && (bot.age > bot.route.until || bot.route.goalY !== bot.moveY
        || Math.pow(bot.moveX - bot.route.goalX, 2) + Math.pow(bot.moveZ - bot.route.goalZ, 2) > 16)) bot.route = null
      var x = bot.moveX, z = bot.moveZ
      var differentFloor = bot.moveY != null && Math.abs(p.getY() - bot.moveY) > 0.75
      // Check for nearby gates before committing to a longer path around a fence.
      var lookahead = routeBudget > 0 && bot.age % 10 === 0 && bot.age >= (bot.routeRetry || 0) ? 6 : 1.2
      if (bot.gateRoute != null && (bot.gateRoute.level !== p.level || bot.age >= bot.gateRoute.until
        || Math.hypot(x - bot.gateRoute.goalX, z - bot.gateRoute.goalZ) > 2
        || Math.hypot(p.getX() - bot.gateRoute.x, p.getZ() - bot.gateRoute.z) < 0.4)) bot.gateRoute = null
      if (bot.gateRoute == null && bot.route == null && canPlan && bot.passage == null
        && bot.age >= (bot.nextGateScan || 0) && !clearSegment(p, x, z, lookahead, null, true)) {
        bot.nextGateScan = bot.age + 20
        bot.gateRoute = gateDetour(bot, x, z)
      }
      if (bot.gateRoute != null) {
        var gate = bot.gateRoute
        if (Math.hypot(p.getX() - gate.approachX, p.getZ() - gate.approachZ) < 0.5) gate.crossing = true
        x = gate.crossing ? gate.x : gate.approachX
        z = gate.crossing ? gate.z : gate.approachZ
      }
      var backtrack = p.onGround() && openPassage(bot, x, z)
      if (bot.gateRoute == null && bot.route == null && canPlan && bot.passage == null) {
        // Plan before reaching the wall when a destination is around a corner.
        if (differentFloor || !clearSegment(p, x, z, lookahead, null, true)) bot.route = findRoute(bot)
      }
      if (bot.route != null) {
        var route = bot.route
        while ((route.goalY == null || p.onGround()) && route.index < route.points.length
          && (route.goalY == null || Math.abs(route.points[route.index].y - p.getY()) <= 0.75)
          && Math.pow(route.points[route.index].x - p.getX(), 2) + Math.pow(route.points[route.index].z - p.getZ(), 2) < 0.0625) route.index++
        if (route.index >= route.points.length) bot.route = null
        else {
          // Skip straight runs, but keep the waypoint where the path turns.
          for (var i = route.index + 1; i < Math.min(route.points.length, route.index + 7); i++) {
            var point = route.points[i]
            var here = route.points[i - 1], before = route.points[i - 2]
            if (before != null && (here.x - before.x !== point.x - here.x
              || here.z - before.z !== point.z - here.z)) break
            if (route.goalY != null && (!p.onGround() || point.y !== route.points[route.index].y
              || Math.abs(p.getY() - point.y) > 0.75)) break
            if (!clearSegment(p, point.x, point.z, 12, route.goalY == null ? null : point.y, true)) break
            route.index = i
          }
          x = route.points[route.index].x
          z = route.points[route.index].z
        }
      }
      if (p.onGround() && bot.route != null) backtrack = openPassage(bot, x, z)
      passage = updatePassage(bot)
      if (passage != null) {
        var offset = passage.side * (passage.aligned ? -1.15 : 0.92)
        x = passage.x + (passage.alongX ? offset : 0)
        z = passage.z + (passage.alongX ? 0 : offset)
        bot.moveSpeed = Math.min(bot.moveSpeed, passage.aligned ? 0.65 : 0.42)
      }
      if (backtrack) {
        bot.gateRoute = null
        if (bot.activity === 'foraging' && bot.moveEntity != null) {
          var drop = bot.moveEntity
          bot.skippedGear = drop
          bot.skipGearUntil = bot.age + 200
          if (bot.loot === drop) bot.loot = null
          if (bot.foodLoot === drop) bot.foodLoot = null
          if (bot.gearLoot === drop) bot.gearLoot = null
          bot.gearGoal = null
        } else if (bot.activity === 'strolling') {
          bot.goal = null
          bot.nextDecision = bot.age + 5
        }
      }
      if (backtrack || (differentFloor && bot.route == null && bot.gateRoute == null && passage == null)
        || (canPlan && !clearSegment(p, x, z, 1.2, null, true))) {
        bot.route = null
        move = false
        if (bot.activity === 'strolling' && bot.goal != null) {
          // Give the walking pathfinder time to retry before abandoning a stroll.
          bot.goal.blockedTicks = (bot.goal.blockedTicks || 0) + 1
          if (bot.goal.blockedTicks >= 60) {
            bot.goal = null
            bot.nextDecision = bot.age + 1
            bot.routeRetry = 0
          }
        }
        bot.activity = 'blocked'
      }
      if (move && Math.hypot(x - p.getX(), z - p.getZ()) < 0.05) move = false
      if (move) {
        if (bot.activity === 'strolling' && bot.goal != null) bot.goal.blockedTicks = 0
        face(bot, x, p.getEyeY(), z)
        var dx = x - p.getX(), dz = z - p.getZ()
        var length = Math.sqrt(dx * dx + dz * dz)
        if (p.onGround() && length > 0.05
          && (bot.moveY == null || Math.abs(angleDelta(bot.lookYaw, p.getYaw())) <= 18)) {
          var nextY = standingY(p, p.getX() + dx / length * Math.min(length, 0.8),
            p.getZ() + dz / length * Math.min(length, 0.8), p.getY(), null, null, true)
          if (nextY != null && nextY > p.getY() + 0.45) p.setJumping(true)
        }
        // Slow down at a waypoint rather than orbiting it at full speed.
        if (bot.route != null || passage != null) bot.moveSpeed = Math.min(bot.moveSpeed, Math.max(0.15, length * 0.6))
      }
    }
    var targetYaw = bot.lookYaw == null ? p.getYaw() : bot.lookYaw
    var targetPitch = bot.lookPitch == null ? p.getPitch() : bot.lookPitch
    var delta = angleDelta(targetYaw, p.getYaw())
    var turn = Math.max(-12, Math.min(12, delta))
    p.setYaw(p.getYaw() + turn)
    p.setPitch(p.getPitch() + Math.max(-6, Math.min(6, targetPitch - p.getPitch())))
    p.setYHeadRot(p.getYaw())
    p.zza = move && Math.abs(delta - turn) <= (passage == null ? 25 : 8) ? bot.moveSpeed : 0
  }


  function graveHit(p, pos) {
    var eye = p.getEyePosition()
    // Try the foot and the upright so low terrain cannot hide the entire grave.
    for (var i = 0; i < 2; i++) {
      var aim = new Vec3(pos.getX() + 0.5, pos.getY() + (i === 0 ? 0.08 : 0.55), pos.getZ() + 0.5)
      var hit = p.level.clip(new ClipContext(eye, aim, ClipBlock.OUTLINE, ClipFluid.NONE, p))
      if (hit.getBlockPos().equals(pos) && String(hit.getType()) === 'BLOCK') return hit
    }
    return null
  }

  function graveSkips(bot) {
    if (bot.graveSkipLevel !== bot.player.level || bot.skippedGraves == null) {
      bot.graveSkipLevel = bot.player.level
      bot.skippedGraves = {}
    }
    return bot.skippedGraves
  }

  function findGrave(bot) {
    var p = bot.player, level = p.level, source = level.getChunkSource()
    var px = p.getX(), py = p.getEyeY(), pz = p.getZ()
    var nearest = GRAVE_RANGE * GRAVE_RANGE, best = null
    var skipped = graveSkips(bot)
    Object.keys(skipped).forEach(function (key) {
      if (bot.age >= skipped[key]) delete skipped[key]
    })
    for (var cx = Math.floor((px - GRAVE_RANGE) / 16); cx <= Math.floor((px + GRAVE_RANGE) / 16); cx++) {
      for (var cz = Math.floor((pz - GRAVE_RANGE) / 16); cz <= Math.floor((pz + GRAVE_RANGE) / 16); cz++) {
        var chunk = source.getChunkNow(cx, cz)
        if (chunk == null) continue
        var positions = chunk.getBlockEntitiesPos().iterator()
        while (positions.hasNext()) {
          var pos = positions.next()
          var dx = pos.getX() + 0.5 - px, dy = pos.getY() + 0.5 - py, dz = pos.getZ() + 0.5 - pz
          var distance = dx * dx + dy * dy + dz * dz
          if (distance > nearest || chunk.getBlockState(pos).getBlock() !== graveBlock
            || skipped[pos.toShortString()] != null || !level.mayInteract(p, pos)) continue
          nearest = distance
          best = pos.immutable()
        }
      }
    }
    return best
  }

  function graveClickAllowed(p, pos, hit, action) {
    var click = MiningHooks.onLeftClickBlock(p, pos, hit.getDirection(), action)
    return !click.isCanceled() && !click.getUseBlock().isFalse() && !click.getUseItem().isFalse()
  }

  function stopGrave(bot, skip) {
    var grave = bot.grave, p = bot.player
    if (grave == null) return
    bot.grave = null
    if (grave.started != null) grave.level.destroyBlockProgress(p.getId(), grave.pos, -1)
    if (skip && grave.level === p.level) graveSkips(bot)[grave.pos.toShortString()] = bot.age + 200
    bot.route = null
    bot.routeRetry = 0
  }

  function workGrave(bot) {
    var p = bot.player, level = p.level
    if (graveBlock == null || !p.gameMode.isSurvival()) return false
    if (bot.grave == null) {
      // Check for graves before the food-hunt decision, even between regular scans.
      var huntingCheck = bot.needsFood && bot.danger == null && bot.combat !== 'off' && bot.age % 10 === 0
      if (!huntingCheck && bot.age < (bot.nextGraveScan || 0)) return false
      // Scan immediately on the first decision, then spread repeat scans out.
      bot.nextGraveScan = bot.age + (bot.nextGraveScan == null ? 15 + p.getId() % 6 : 20)
      var found = findGrave(bot)
      if (found == null) return false
      bot.grave = { level: level, pos: found, approachUntil: bot.age + 440,
        progressCheck: bot.age + 80, lastX: p.getX(), lastY: p.getY(), lastZ: p.getZ() }
      bot.route = null
      bot.routeRetry = 0
    }
    var grave = bot.grave, pos = grave.pos
    if (grave.level !== level || !level.hasChunkAt(pos)) { stopGrave(bot); return false }
    var stateAt = level.getBlockState(pos)
    if (stateAt.getBlock() !== graveBlock) { stopGrave(bot); return false }
    if (!level.mayInteract(p, pos) || p.blockActionRestricted(level, pos, p.gameMode.getGameModeForPlayer())) {
      stopGrave(bot, true)
      return false
    }
    var hit = p.canInteractWithBlock(pos, 0) ? graveHit(p, pos) : null
    if (hit == null) {
      if (grave.started != null || bot.age >= grave.approachUntil) { stopGrave(bot, true); return false }
      if (bot.age >= grave.progressCheck) {
        var moved = Math.hypot(p.getX() - grave.lastX, p.getY() - grave.lastY, p.getZ() - grave.lastZ)
        if (moved < 0.5) { stopGrave(bot, true); return false }
        grave.progressCheck = bot.age + 80
        grave.lastX = p.getX(); grave.lastY = p.getY(); grave.lastZ = p.getZ()
      }
      walkTo(bot, pos.getX() + 0.5, pos.getZ() + 0.5, 0.85, pos.getY())
      bot.activity = 'approaching grave'
      return true
    }
    var progress = stateAt.getDestroyProgress(p, level, pos)
    if (progress <= 0 || (grave.started != null && bot.age - grave.started >= 400)) {
      stopGrave(bot, true)
      return false
    }
    var aim = hit.getLocation()
    face(bot, aim.x, aim.y, aim.z)
    bot.activity = 'mining grave'
    if (grave.started == null) {
      if (!graveClickAllowed(p, pos, hit, DigAction.START_DESTROY_BLOCK)) { stopGrave(bot, true); return false }
      grave.started = bot.age
      grave.progress = 0
      grave.stage = -1
    }
    grave.progress += progress
    if ((bot.age - grave.started) % 6 === 0) p.swing(Hand.MAIN_HAND)
    if (grave.progress >= 1) {
      // Keep progress with this attempt. The vanilla packet handler retains
      // its last mining position even after aborting or rejecting a start.
      if (graveClickAllowed(p, pos, hit, DigAction.STOP_DESTROY_BLOCK)
        && level.getBlockState(pos).getBlock() === graveBlock) p.gameMode.destroyBlock(pos)
      stopGrave(bot, level.getBlockState(pos).getBlock() === graveBlock)
    } else {
      var stage = Math.floor(grave.progress * 10)
      if (stage !== grave.stage) {
        level.destroyBlockProgress(p.getId(), pos, stage)
        grave.stage = stage
      }
    }
    return true
  }

  function availableBed(p, pos) {
    if (!p.level.hasChunkAt(pos)) return false
    var state = p.level.getBlockState(pos)
    if (!(state.getBlock() instanceof BedBlock) || state.getValue(BedBlock.PART) !== BedPart.HEAD) return false
    if (!state.getValue(BedBlock.OCCUPIED)) return true
    return p.level.getEntitiesOfClass(Player, new AABB(pos).inflate(1), function (sleeper) {
      return sleeper.isSleeping() && sleeper.getSleepingPos().filter(function (bed) { return bed.equals(pos) }).isPresent()
    }).isEmpty()
  }

  function findBed(bot) {
    var p = bot.player
    var x = p.getX(), y = Math.floor(p.getY()), z = p.getZ()
    var chunks = p.level.getChunkSource()
    var best = null
    var nearest = BED_RANGE * BED_RANGE
    // Beds already have block entities, so inspect the loaded chunks directly.
    for (var cx = Math.floor((x - BED_RANGE) / 16); cx <= Math.floor((x + BED_RANGE) / 16); cx++) {
      for (var cz = Math.floor((z - BED_RANGE) / 16); cz <= Math.floor((z + BED_RANGE) / 16); cz++) {
        var chunk = chunks.getChunkNow(cx, cz)
        if (chunk == null) continue
        var entities = chunk.getBlockEntities().values().iterator()
        while (entities.hasNext()) {
          var entity = entities.next()
          if (!(entity instanceof BedBlockEntity)) continue
          var pos = entity.getBlockPos()
          if (Math.abs(pos.getY() - y) > BED_VERTICAL_RANGE) continue
          var dx = pos.getX() + 0.5 - x, dz = pos.getZ() + 0.5 - z
          var distance = dx * dx + dz * dz
          if (distance > nearest || (bot.skippedBed != null
            && bot.age < bot.skipBedUntil && bot.skippedBed.equals(pos))) continue
          if (availableBed(p, pos)) {
            best = pos
            nearest = distance
          }
        }
      }
    }
    return best
  }

  function seekBed(bot) {
    var p = bot.player
    if (!p.level.isNight() || !BedBlock.canSetSpawn(p.level)
      || p.hurtTime > 0 || bot.danger != null || bot.retaliation != null) {
      if (bot.shelter != null && p.isSleeping()) p.stopSleepInBed(true, true)
      bot.shelter = null
      return false
    }
    if (p.isSleeping()) {
      bot.activity = 'sleeping'
      return true
    }
    var shelter = bot.shelter
    if (shelter != null && (shelter.level !== p.level || bot.age >= shelter.until || !availableBed(p, shelter.pos))) {
      bot.skippedBed = shelter.pos
      bot.skipBedUntil = bot.age + 1200
      bot.shelter = null
      return false
    }
    if (bot.shelter == null && bedScanBudget > 0 && bot.age >= (bot.nextBedScan || 0)) {
      bedScanBudget--
      bot.nextBedScan = bot.age + 900 + p.getRandom().nextInt(301)
      var bed = findBed(bot)
      if (bed != null) {
        bot.shelter = { pos: bed, level: p.level, until: bot.age + 600, nextUse: bot.age }
        bot.route = null
        bot.gateRoute = null
        bot.routeRetry = 0
      }
    }
    shelter = bot.shelter
    if (shelter == null) return false
    var pos = shelter.pos
    var center = pos.getCenter()
    if (pos.distToCenterSqr(p.getX(), p.getY(), p.getZ()) <= 9) {
      var hit = p.level.clip(new ClipContext(p.getEyePosition(), center, ClipBlock.OUTLINE, ClipFluid.NONE, p))
      var clicked = hit.getBlockPos()
      var state = p.level.getBlockState(pos)
      var foot = pos.relative(state.getValue(BedBlock.FACING).getOpposite())
      if (hit.getDirection() != null && (clicked.equals(pos) || clicked.equals(foot))
        && String(hit.getType()) === 'BLOCK') {
        if (bot.age >= shelter.nextUse) {
          shelter.nextUse = bot.age + 8
          useBlock(p, clicked)
          if (p.isSleeping()) bot.activity = 'sleeping'
        }
        return true
      }
    }
    bot.activity = 'seeking bed'
    walkTo(bot, pos.getX() + 0.5, pos.getZ() + 0.5, 0.95, pos.getY())
    return true
  }

  function needsAir(bot) {
    var p = bot.player
    if (!p.isInWater() && !bot.refillingAir) {
      bot.airExit = null
      return false
    }
    var submerged = p.isUnderWater()
    var air = p.getAirSupply(), maxAir = p.getMaxAirSupply()
    if (!submerged && p.isInWater()) {
      bot.airExit = { level: p.level, x: p.getX(), y: p.getEyeY(), z: p.getZ() }
    }
    if (air <= maxAir * LOW_AIR_FRACTION) bot.refillingAir = true
    else if (!submerged && air >= maxAir) bot.refillingAir = false
    return bot.refillingAir === true
  }

  function surfaceForAir(bot) {
    var p = bot.player
    if (bot.eating) finishMeal(bot)
    bot.activity = 'surfacing'
    var exit = bot.airExit
    if (exit == null || exit.level !== p.level || !p.isUnderWater()) return
    // Head back toward the last breathing spot if a solid block is overhead.
    var eye = p.getEyePosition()
    var above = eye.add(0, Math.max(1, exit.y - eye.y + 0.25), 0)
    var hit = p.level.clip(new ClipContext(eye, above, ClipBlock.COLLIDER, ClipFluid.NONE, p))
    if (String(hit.getType()) === 'BLOCK') walkTo(bot, exit.x, exit.z, 1)
  }

  function swim(bot, depth, surfacing) {
    var p = bot.player
    var inWater = p.isInWater()
    var diving = inWater && !surfacing && depth != null && p.getY() > depth + 0.30
    if (diving || bot.diving) p.setShiftKeyDown(diving)
    bot.diving = diving
    if (inWater) p.setJumping(surfacing || depth == null || p.getY() < depth - 0.30)
  }

  function think(bot) {
    var p = bot.player
    // Discard destinations and waypoints from before a teleport.
    if (bot.lastX != null && (bot.lastLevel !== p.level
      || Math.pow(p.getX() - bot.lastX, 2) + Math.pow(p.getZ() - bot.lastZ, 2) > 256
      || Math.abs(p.getY() - bot.lastY) > 8)) {
      stopGrave(bot)
      bot.gateRoute = null
      bot.passage = null
      bot.shelter = null
      bot.airExit = null
      bot.goal = null; bot.route = null; bot.loot = null; bot.target = null
      bot.gearLoot = null; bot.gearGoal = null; bot.nextGraveScan = null
      bot.lootr = null; bot.ladder = null; bot.nextLootrScan = 0; bot.lastPassage = null
      bot.nextDecision = 0; bot.routeRetry = 0
    }
    bot.moveSpeed = 0
    bot.moveEntity = null
    var surfacing = needsAir(bot)
    if (bot.safeTicks == null) bot.safeTicks = 0
    if (bot.age % 10 === 0) {
      scanDanger(bot)
      if (!surfacing) { gather(bot); bot.needsFood = !hasFood(p) }
    }
    else if (bot.eating) scanDanger(bot)
    if (bot.danger != null && (!threat(bot, bot.danger) || p.distanceToEntitySqr(bot.danger) > 256)) bot.danger = null
    if (bot.danger != null || p.hurtTime > 0) bot.safeTicks = 0
    else bot.safeTicks++
    if (p.getHealth() <= p.getMaxHealth() * 0.4) bot.recovering = true
    else if (p.getHealth() >= p.getMaxHealth() * 0.7) bot.recovering = false
    var attacker = p.getLastHurtByMob()
    var hurtStamp = p.getLastHurtByMobTimestamp()
    if (attacker != null && (attacker !== bot.lastAttacker || hurtStamp !== bot.lastHurtStamp)
      && retaliationTarget(bot, attacker)) {
      bot.retaliation = attacker
      bot.huntTarget = null
      bot.route = null
      bot.routeRetry = 0
      bot.safeTicks = 0
      bot.danger = attacker
      if (bot.eating) finishMeal(bot)
    }
    bot.lastAttacker = attacker
    bot.lastHurtStamp = hurtStamp
    if (bot.retaliation != null && !retaliationTarget(bot, bot.retaliation)) bot.retaliation = null
    if (!bot.recovering && bot.retaliation != null) bot.target = bot.retaliation
    if (bot.huntTarget != null && (!bot.needsFood || !foodAnimal(bot, bot.huntTarget)
      || (bot.foodLoot != null && allowedDrop(p, bot.foodLoot)))) {
      if (!bot.huntTarget.isAlive()) bot.waitForFoodUntil = bot.age + 30
      if (bot.target === bot.huntTarget) { bot.target = null; bot.route = null }
      bot.huntTarget = null
    }
    p.xxa = 0
    p.zza = 0
    p.setJumping(false)
    p.setSprinting(false)
    if (bot.eating && (bot.danger != null || p.hurtTime > 0 || !p.isUsingItem())) finishMeal(bot)
    var melee = null, ranged = null, swimY = null, workingGrave = false
    if (surfacing) {
      surfaceForAir(bot)
    } else if (bot.recovering && bot.danger != null) {
      if (p.isSleeping()) seekBed(bot)
      bot.target = null
      bot.goal = null
      bot.nextDecision = 0
      var dx = p.getX() - bot.danger.getX()
      var dz = p.getZ() - bot.danger.getZ()
      if (dx * dx + dz * dz < 0.01) dx = 1
      walkTo(bot, p.getX() + dx * 4, p.getZ() + dz * 4, 1)
      p.setSprinting(true)
      bot.activity = 'fleeing'
    } else if (bot.eating || tryMeal(bot)) {
      bot.moveSpeed = 0
      bot.target = null
      bot.activity = 'eating'
    } else if (seekBed(bot)) {
      bot.target = null
      bot.huntTarget = null
    } else if (bot.retaliation == null && (seekGear(bot) || (workingGrave = workGrave(bot)) || seekLootr(bot))) {
      bot.target = null
      bot.huntTarget = null
    } else {
      if (bot.target != null && (!validTarget(bot, bot.target)
        || (bot.recovering && bot.target !== bot.huntTarget))) bot.target = null
      if (bot.target != null && bot.target === bot.huntTarget && !bot.recovering
        && bot.danger != null && acceptable(bot, bot.danger)) {
        bot.target = bot.danger; bot.huntTarget = null; bot.route = null
      }
      if (!bot.recovering && bot.target == null && bot.combat !== 'off' && bot.age % 10 === 0) {
        var targets = p.level.getEntitiesOfClass(Mob, p.getBoundingBox().inflate(12), function (e) { return acceptable(bot, e) })
        var nearest = 145
        for (var i = 0; i < targets.size(); i++) {
          var candidate = targets.get(i)
          var distance = p.distanceToEntitySqr(candidate)
          if (distance < nearest) { nearest = distance; bot.target = candidate }
        }
      }
      // Retaliation and hostile combat take precedence over hunting. While
      // recovering, a bot may still hunt safe food animals away from danger.
      if (bot.target == null && bot.needsFood && bot.danger == null
        && bot.combat !== 'off' && bot.age % 10 === 0
        && bot.age >= (bot.waitForFoodUntil || 0)
        && !(bot.foodLoot != null && allowedDrop(p, bot.foodLoot))) {
        var animals = p.level.getEntitiesOfClass(Mob, p.getBoundingBox().inflate(24), function (e) { return foodAnimal(bot, e) })
        var nearestAnimal = 577
        for (var a = 0; a < animals.size(); a++) {
          var animal = animals.get(a)
          var animalDistance = p.distanceToEntitySqr(animal)
          if (animalDistance < nearestAnimal) { nearestAnimal = animalDistance; bot.huntTarget = animal }
        }
        if (bot.huntTarget != null) bot.target = bot.huntTarget
      }
      if (bot.target != null) {
        var targetDistance = p.distanceToEntitySqr(bot.target)
        if (bot.target.isUnderWater()) swimY = bot.target.getY()
        var changingDepth = swimY != null && (!p.isInWater() || Math.abs(p.getY() - swimY) > 0.75)
        if (chooseRanged(bot, targetDistance, !changingDepth && !p.isUnderWater())) {
          ranged = bot.target
          var aimY = ranged.getY() + (ranged.getEyeY() - ranged.getY()) * 0.8 + targetDistance * 0.003
          face(bot, ranged.getX(), aimY, ranged.getZ())
        } else {
          face(bot, bot.target.getX(), bot.target.getEyeY(), bot.target.getZ())
          if (changingDepth || targetDistance > MELEE_RANGE_SQUARED) walkToEntity(bot, bot.target, 0.95)
          else melee = bot.target
        }
        bot.activity = bot.target === bot.huntTarget ? 'hunting' : 'fighting'
      } else if (bot.loot != null && allowedLoot(p, bot.loot) && wantsLoot(bot, bot.loot)) {
        walkToEntity(bot, bot.loot, 1)
        bot.activity = 'foraging'
      } else {
        bot.loot = null
        stroll(bot)
        bot.activity = bot.moveSpeed > 0 ? 'strolling' : 'idle'
      }
    }
    if (!workingGrave) stopGrave(bot)
    if (bot.rangedTarget !== ranged) stopRanged(bot)
    if (!p.isSleeping()) {
      steer(bot)
      if (ranged != null) strafe(bot)
      swim(bot, swimY, surfacing)
    }
    // ServerLevel runs ServerPlayer.tick; no socket listener runs Player.tick.
    p.doTick()
    if (ranged != null && p.isAlive()
      && p.distanceToEntitySqr(ranged) <= RANGED_RANGE_SQUARED && validTarget(bot, ranged)) {
      useRanged(bot, ranged)
    } else stopRanged(bot)
    // Player.tick refreshes held-item attributes and resets cooldown on swaps.
    // Player.attack samples 0.5 and ServerPlayer.swing resets the cooldown.
    if (melee != null && p.isAlive() && melee.isAlive() && p.distanceToEntitySqr(melee) <= MELEE_RANGE_SQUARED
      && p.getAttackStrengthScale(0.5) >= 1 && p.hasLineOfSight(melee)) {
      p['attack(net.minecraft.world.entity.Entity)'](melee)
      p.swing(Hand.MAIN_HAND)
    }
    bot.lastX = p.getX(); bot.lastY = p.getY(); bot.lastZ = p.getZ(); bot.lastLevel = p.level
    p.level.getChunkSource().move(p)
    p.connection.chunkSender.sendNextChunks(p)
    p.connection.chunkSender.onChunkBatchReceivedByClient(9)
    bot.age++
  }


  ServerEvents.tick(function (event) {
    routeBudget = 2
    bedScanBudget = 1
    lootrScanBudget = 2
    ladderScanBudget = 1
    for (var i = state.bots.length - 1; i >= 0; i--) {
      var bot = state.bots[i]
      try {
        if (!bot.player.isAlive() || bot.player.isRemoved() || !bot.transport.connection.isConnected()
          || event.server.getPlayerList().getPlayer(bot.player.getGameProfile().getId()) !== bot.player) {
          forget(i, event.server)
          continue
        }
        if (bot.spawnPlacement != null) {
          bot.spawnPlacement.remaining--
          if (bot.spawnPlacement.remaining > 0) {
            // Let normal player physics tick while login hooks finish, but
            // begin roaming/combat only after the final placement.
            bot.activity = 'joining'
            bot.player.xxa = 0; bot.player.zza = 0
            bot.player.setJumping(false); bot.player.setSprinting(false)
            bot.player.doTick()
            bot.player.level.getChunkSource().move(bot.player)
            bot.player.connection.chunkSender.sendNextChunks(bot.player)
            bot.player.connection.chunkSender.onChunkBatchReceivedByClient(9)
            bot.age++
            continue
          }
          completeSpawnPlacement(bot, event.server)
        }
        think(bot)
      } catch (error) {
        console.error('[loadbot] Removing bot after AI error: ' + String(error))
        try { forget(i, event.server) }
        catch (cleanupError) { console.error('[loadbot] Removal failed: ' + String(cleanupError)) }
      }
    }
  })

  ServerEvents.unloaded(function () {
    for (var i = 0; i < state.bots.length; i++) {
      state.bots[i].transport.connection.closeTransport()
    }
    state.bots = []
    ownedPlayers = {}
  })

  function selected(name) {
    for (var i = 0; i < state.bots.length; i++) {
      if (String(state.bots[i].player.getGameProfile().getName()) === name) return i
    }
    return -1
  }

  ServerEvents.commandRegistry(function (event) {
    var C = event.commands
    function names(ctx, builder) {
      for (var i = 0; i < state.bots.length; i++) builder.suggest(String(state.bots[i].player.getGameProfile().getName()))
      return builder.buildFuture()
    }
    function change(ctx, kind) {
      var name = String(StringArgument.getString(ctx, 'name'))
      var index = selected(name)
      if (index < 0) { ctx.source.sendFailure(Text.of('No owned load bot named ' + name)); return 0 }
      if (kind === 'remove') forget(index, ctx.source.server)
      else if (kind === 'radius') {
        var bot = state.bots[index]
        bot.radius = IntegerArgument.getInteger(ctx, 'blocks')
        bot.goal = null
        bot.route = null
        bot.routeRetry = 0
        bot.nextDecision = 0
      } else {
        var mode = String(StringArgument.getString(ctx, 'mode'))
        if (mode !== 'hostile' && mode !== 'mobs' && mode !== 'off') {
          ctx.source.sendFailure(Text.of('Combat modes: hostile, mobs, off')); return 0
        }
        state.bots[index].combat = mode
        state.bots[index].target = null
      }
      say(ctx.source, 'Updated ' + name + '.')
      return 1
    }
    event.register(C.literal('loadbot').requires(function (source) { return source.hasPermission(2) })
      .executes(function (ctx) { say(ctx.source, '/loadbot spawn [count] | list | remove <name|all> | combat <name> <hostile|mobs|off> | radius <name> <blocks>'); return 1 })
      .then(C.literal('spawn').executes(function (ctx) { return spawn(ctx.source, 1) })
        .then(C.argument('count', IntegerArgument.integer(1, MAX_BOTS)).executes(function (ctx) { return spawn(ctx.source, IntegerArgument.getInteger(ctx, 'count')) })))
      .then(C.literal('list').executes(function (ctx) {
        var lines = []
        for (var i = 0; i < state.bots.length; i++) {
          var bot = state.bots[i]
          lines.push(String(bot.player.getGameProfile().getName()) + ' hp=' + Math.ceil(bot.player.getHealth())
            + ' combat=' + bot.combat + ' radius=' + bot.radius + ' activity=' + (bot.activity || 'idle'))
        }
        say(ctx.source, lines.length ? lines.join('\n') : 'No load bots.')
        return 1
      }))
      .then(C.literal('remove')
        .then(C.literal('all').executes(function (ctx) {
          var count = state.bots.length
          for (var i = state.bots.length - 1; i >= 0; i--) forget(i, ctx.source.server)
          say(ctx.source, 'Removed ' + count + ' load bot(s).'); return count
        }))
        .then(C.argument('name', StringArgument.word()).suggests(names).executes(function (ctx) { return change(ctx, 'remove') })))
      .then(C.literal('combat').then(C.argument('name', StringArgument.word()).suggests(names)
        .then(C.argument('mode', StringArgument.word()).suggests(function (ctx, builder) {
          builder.suggest('hostile'); builder.suggest('mobs'); builder.suggest('off'); return builder.buildFuture()
        }).executes(function (ctx) { return change(ctx, 'combat') }))))
      .then(C.literal('radius').then(C.argument('name', StringArgument.word()).suggests(names)
        .then(C.argument('blocks', IntegerArgument.integer(1, 128)).executes(function (ctx) { return change(ctx, 'radius') })))))
  })
})()

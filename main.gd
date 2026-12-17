extends Node3D

var player: CharacterBody3D
var camera: Camera3D
var enemies = []
var score = 0
var player_health = 100
var ammo = 30
var max_ammo = 30
var current_weapon = 0 
var is_aiming = false
var game_started = false
var game_over = false
var missions_completed = 0

var ui_layer: Control
var health_label: Label
var ammo_label: Label
var score_label: Label
var menu_panel: Control
var gameover_panel: Control

func _ready():
	setup_environment()
	setup_player()
	setup_enemies()
	setup_ui()

func setup_environment():
	var sun = DirectionalLight3D.new()
	sun.name = "Sun"
	sun.rotation_degrees = Vector3(-50, 40, 0)
	sun.shadow_enabled = true
	add_child(sun)

	var env = WorldEnvironment.new()
	var env_res = Environment.new()
	env_res.background_mode = Environment.BG_COLOR
	env_res.bg_color = Color(0.4, 0.6, 0.9)
	env_res.ambient_light_color = Color(0.3, 0.3, 0.4)
	env.environment = env_res
	add_child(env)

	var ground = MeshInstance3D.new()
	var plane = PlaneMesh.new()
	plane.size = Vector2(200, 200)
	ground.mesh = plane
	var mat = StandardMaterial3D.new()
	mat.albedo_color = Color(0.2, 0.5, 0.2)
	ground.material_override = mat
	add_child(ground)

	for i in range(15):
		var house = MeshInstance3D.new()
		var box = BoxMesh.new()
		box.size = Vector3(randf_range(4, 8), randf_range(3, 7), randf_range(4, 8))
		house.mesh = box
		var hmat = StandardMaterial3D.new()
		hmat.albedo_color = Color(randf_range(0.5, 0.8), randf_range(0.3, 0.5), randf_range(0.2, 0.4))
		house.material_override = hmat
		house.position = Vector3(randf_range(-80, 80), box.size.y / 2, randf_range(-80, 80))
		add_child(house)

func setup_player():
	player = CharacterBody3D.new()
	player.name = "Player"
	player.position = Vector3(0, 1, 0)
	add_child(player)

	var mesh = MeshInstance3D.new()
	var capsule = CapsuleMesh.new()
	capsule.radius = 0.5
	capsule.height = 2.0
	mesh.mesh = capsule
	var mat = StandardMaterial3D.new()
	mat.albedo_color = Color(0.1, 0.2, 0.6)
	mesh.material_override = mat
	mesh.position.y = 1.0
	player.add_child(mesh)

	var col = CollisionShape3D.new()
	var shape = CapsuleShape3D.new()
	shape.radius = 0.5
	shape.height = 2.0
	col.shape = shape
	col.position.y = 1.0
	player.add_child(col)

	var spring_arm = SpringArm3D.new()
	spring_arm.name = "SpringArm"
	spring_arm.spring_length = 5.0
	spring_arm.position.y = 1.5
	player.add_child(spring_arm)

	camera = Camera3D.new()
	camera.name = "Camera3D"
	spring_arm.add_child(camera)
	camera.position = Vector3(0, 0, 0)

func setup_enemies():
	for i in range(10):
		var enemy = CharacterBody3D.new()
		enemy.name = "Enemy_" + str(i)
		var angle = randf() * PI * 2
		var dist = randf_range(20, 80)
		enemy.position = Vector3(cos(angle) * dist, 1, sin(angle) * dist)
		add_child(enemy)

		var mesh = MeshInstance3D.new()
		var capsule = CapsuleMesh.new()
		capsule.radius = 0.5
		capsule.height = 2.0
		mesh.mesh = capsule
		var mat = StandardMaterial3D.new()
		mat.albedo_color = Color(0.8, 0.2, 0.2)
		mesh.material_override = mat
		mesh.position.y = 1.0
		enemy.add_child(mesh)

		var col = CollisionShape3D.new()
		var shape = CapsuleShape3D.new()
		shape.radius = 0.5
		shape.height = 2.0
		col.shape = shape
		col.position.y = 1.0
		enemy.add_child(col)

		enemies.append(enemy)

func setup_ui():
	ui_layer = Control.new()
	ui_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(ui_layer)

	health_label = Label.new()
	health_label.text = "HP: 100"
	health_label.position = Vector2(30, 30)
	health_label.add_theme_font_size_override("font_size", 24)
	ui_layer.add_child(health_label)

	ammo_label = Label.new()
	ammo_label.text = "AMMO: 30/30"
	ammo_label.position = Vector2(30, 70)
	ammo_label.add_theme_font_size_override("font_size", 24)
	ui_layer.add_child(ammo_label)

	score_label = Label.new()
	score_label.text = "SCORE: 0"
	score_label.position = Vector2(30, 110)
	score_label.add_theme_font_size_override("font_size", 24)
	ui_layer.add_child(score_label)

	var fire_btn = Button.new()
	fire_btn.text = "FIRE"
	fire_btn.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	fire_btn.offset_left = -150
	fire_btn.offset_top = -150
	fire_btn.offset_right = -50
	fire_btn.offset_bottom = -70
	fire_btn.pressed.connect(_on_fire_pressed)
	ui_layer.add_child(fire_btn)

	var reload_btn = Button.new()
	reload_btn.text = "RELOAD"
	reload_btn.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	reload_btn.offset_left = -270
	reload_btn.offset_top = -150
	reload_btn.offset_right = -170
	reload_btn.offset_bottom = -70
	reload_btn.pressed.connect(_on_reload_pressed)
	ui_layer.add_child(reload_btn)

	menu_panel = Control.new()
	menu_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui_layer.add_child(menu_panel)

	var bg = ColorRect.new()
	bg.color = Color(0.1, 0.1, 0.1, 0.9)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	menu_panel.add_child(bg)

	var title = Label.new()
	title.text = "EXTIRO STRIKE"
	title.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	title.offset_top = 100
	title.add_theme_font_size_override("font_size", 48)
	menu_panel.add_child(title)

	var start_btn = Button.new()
	start_btn.text = "START GAME"
	start_btn.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	start_btn.offset_left = -100
	start_btn.offset_top = -30
	start_btn.offset_right = 100
	start_btn.offset_bottom = 30
	start_btn.pressed.connect(_on_start_pressed)
	menu_panel.add_child(start_btn)

func _on_start_pressed():
	game_started = true
	menu_panel.visible = false

func _on_fire_pressed():
	if not game_started or game_over: return
	if ammo > 0:
		ammo -= 1
		ammo_label.text = "AMMO: " + str(ammo) + "/" + str(max_ammo)
		for enemy in enemies:
			if is_instance_valid(enemy) and player.position.distance_to(enemy.position) < 30.0:
				enemy.queue_free()
				enemies.erase(enemy)
				score += 100
				score_label.text = "SCORE: " + str(score)
				break

func _on_reload_pressed():
	ammo = max_ammo
	ammo_label.text = "AMMO: " + str(ammo) + "/" + str(max_ammo)

func _process(delta):
	if not game_started or game_over: return
	for enemy in enemies:
		if is_instance_valid(enemy):
			var dir = (player.position - enemy.position).normalized()
			enemy.velocity = dir * 2.0
			enemy.move_and_slide()
			if enemy.position.distance_to(player.position) < 1.5:
				player_health -= 1
				health_label.text = "HP: " + str(player_health)
				if player_health <= 0:
					game_over = true

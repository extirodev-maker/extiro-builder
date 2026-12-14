import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const PixelGunApp());
}

class PixelGunApp extends StatelessWidget {
  const PixelGunApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Pixel Gun Strike',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        primarySwatch: Colors.red,
        scaffoldBackgroundColor: const Color(0xFF121216),
      ),
      home: const MainMenuScreen(),
    );
  }
}

// --- GAME STATE / DATA MODELS ---
class GameData {
  static int coins = 100;
  static int highScore = 0;
  static int selectedGunIndex = 0;
  static List<bool> unlockedGuns = [true, false, false];

  static Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    coins = prefs.getInt('coins') ?? 100;
    highScore = prefs.getInt('highScore') ?? 0;
    selectedGunIndex = prefs.getInt('selectedGunIndex') ?? 0;
    List<String>? unlockedStr = prefs.getStringList('unlockedGuns');
    if (unlockedStr != null) {
      unlockedGuns = unlockedStr.map((e) => e == 'true').toList();
    }
  }

  static Future<void> save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt('coins', coins);
    await prefs.setInt('highScore', highScore);
    await prefs.setInt('selectedGunIndex', selectedGunIndex);
    await prefs.setStringList('unlockedGuns', unlockedGuns.map((e) => e.toString()).toList());
  }
}

class GunInfo {
  final String name;
  final int damage;
  final int maxAmmo;
  final double fireRate; // seconds per shot
  final int price;
  final IconData icon;

  GunInfo({
    required this.name,
    required this.damage,
    required this.maxAmmo,
    required this.fireRate,
    required this.price,
    required this.icon,
  });
}

final List<GunInfo> availableGuns = [
  GunInfo(name: 'Pistol 9mm', damage: 25, maxAmmo: 12, fireRate: 0.4, price: 0, icon: Icons.pest_control_rodent),
  GunInfo(name: 'Shotgun X', damage: 70, maxAmmo: 6, fireRate: 0.8, price: 150, icon: Icons.bolt),
  GunInfo(name: 'Assault Rifle', damage: 40, maxAmmo: 30, fireRate: 0.15, price: 300, icon: Icons.local_fire_department),
];

// --- MAIN MENU SCREEN ---
class MainMenuScreen extends StatefulWidget {
  const MainMenuScreen({super.key});

  @override
  State<MainMenuScreen> createState() => _MainMenuScreenState();
}

class _MainMenuScreenState extends State<MainMenuScreen> {
  @override
  void initState() {
    super.initState();
    GameData.load().then((_) => setState(() {}));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF1F1C2C), Color(0xFF928DAB)],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24.0),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.security, size: 80, color: Colors.redAccent)
                      .animate(onPlay: (controller) => controller.repeat())
                      .shimmer(duration: 2000.ms),
                  const SizedBox(height: 10),
                  const Text(
                    'PIXEL GUN STRIKE',
                    style: TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2,
                      color: Colors.white,
                    ),
                  ),
                  const Text(
                    'Offline Tactical Survival',
                    style: TextStyle(fontSize: 14, color: Colors.white70),
                  ),
                  const SizedBox(height: 40),
                  _menuButton(context, 'PLAY GAME', Icons.play_arrow, () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (context) => const GamePlayScreen()),
                    ).then((_) => setState(() {}));
                  }),
                  const SizedBox(height: 16),
                  _menuButton(context, 'ARMORY & SHOP', Icons.shopping_bag, () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (context) => const ShopScreen()),
                    ).then((_) => setState(() {}));
                  }),
                  const SizedBox(height: 16),
                  _menuButton(context, 'MISSIONS', Icons.star, () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (context) => const MissionScreen()),
                    );
                  }),
                  const SizedBox(height: 40),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.monetization_on, color: Colors.amber),
                      const SizedBox(width: 8),
                      Text('Coins: ${GameData.coins}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(width: 24),
                      const Icon(Icons.emoji_events, color: Colors.orangeAccent),
                      const SizedBox(width: 8),
                      Text('Best Score: ${GameData.highScore}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _menuButton(BuildContext context, String title, IconData icon, VoidCallback onPressed) {
    return SizedBox(
      width: 240,
      height: 54,
      child: ElevatedButton.icon(
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.red[800],
          foregroundColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          elevation: 6,
        ),
        onPressed: onPressed,
        icon: Icon(icon),
        label: Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
      ),
    );
  }
}

// --- SHOP / ARMORY SCREEN ---
class ShopScreen extends StatefulWidget {
  const ShopScreen({super.key});

  @override
  State<ShopScreen> createState() => _ShopScreenState();
}

class _ShopScreenState extends State<ShopScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Armory & Shop'),
        backgroundColor: const Color(0xFF1E1E24),
        actions: [
          Center(
            child: Padding(
              padding: const EdgeInsets.only(right: 16.0),
              child: Row(
                children: [
                  const Icon(Icons.monetization_on, color: Colors.amber, size: 20),
                  const SizedBox(width: 4),
                  Text('${GameData.coins}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                ],
              ),
            ),
          ),
        ],
      ),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: availableGuns.length,
        itemBuilder: (context, index) {
          final gun = availableGuns[index];
          final isUnlocked = GameData.unlockedGuns[index];
          final isSelected = GameData.selectedGunIndex == index;

          return Card(
            color: const Color(0xFF1E1E24),
            margin: const EdgeInsets.only(bottom: 16),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Row(
                children: [
                  Icon(gun.icon, size: 48, color: Colors.redAccent),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(gun.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 4),
                        Text('Damage: ${gun.damage} | Ammo: ${gun.maxAmmo}', style: const TextStyle(color: Colors.white70)),
                      ],
                    ),
                  ),
                  if (isUnlocked)
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: isSelected ? Colors.green : Colors.grey[700],
                      ),
                      onPressed: () {
                        setState(() {
                          GameData.selectedGunIndex = index;
                        });
                        GameData.save();
                      },
                      child: Text(isSelected ? 'Equipped' : 'Equip'),
                    )
                  else
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(backgroundColor: Colors.amber[800]),
                      onPressed: () {
                        if (GameData.coins >= gun.price) {
                          setState(() {
                            GameData.coins -= gun.price;
                            GameData.unlockedGuns[index] = true;
                            GameData.selectedGunIndex = index;
                          });
                          GameData.save();
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Successfully purchased ${gun.name}!')),
                          );
                        } else {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Not enough coins! Play more to earn.')),
                          );
                        }
                      },
                      child: Text('Buy (${gun.price})'),
                    ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

// --- MISSIONS SCREEN ---
class MissionScreen extends StatelessWidget {
  const MissionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Missions & Objectives')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          ListTile(
            leading: Icon(Icons.military_tech, color: Colors.amber, size: 36),
            title: Text('Survive Wave 5'),
            subtitle: Text('Reward: 50 Coins'),
            trailing: Icon(Icons.check_circle, color: Colors.green),
          ),
          Divider(),
          ListTile(
            leading: Icon(Icons.military_tech, color: Colors.grey, size: 36),
            title: Text('Eliminate 50 Enemies'),
            subtitle: Text('Reward: 100 Coins'),
            trailing: Icon(Icons.lock, color: Colors.grey),
          ),
          Divider(),
          ListTile(
            leading: Icon(Icons.military_tech, color: Colors.grey, size: 36),
            title: Text('Unlock All Guns'),
            subtitle: Text('Reward: 200 Coins'),
            trailing: Icon(Icons.lock, color: Colors.grey),
          ),
        ],
      ),
    );
  }
}

// --- GAMEPLAY SCREEN ---
class GamePlayScreen extends StatefulWidget {
  const GamePlayScreen({super.key});

  @override
  State<GamePlayScreen> createState() => _GamePlayScreenState();
}

class _Enemy {
  double x;
  double y;
  double speed;
  int health;
  int maxHealth;

  _Enemy({required this.x, required this.y, required this.speed, required this.health, required this.maxHealth});
}

class _Bullet {
  double x;
  double y;
  int damage;

  _Bullet({required this.x, required this.y, required this.damage});
}

class _GamePlayScreenState extends State<GamePlayScreen> with SingleTickerProviderStateMixin {
  late Timer _gameLoop;
  final Random _random = Random();

  // Player stats
  int _playerHp = 100;
  int _score = 0;
  int _wave = 1;
  late GunInfo _currentGun;
  late int _currentAmmo;
  bool _isReloading = false;

  // Entities
  final List<_Enemy> _enemies = [];
  final List<_Bullet> _bullets = [];

  // Arena boundaries (virtual coordinates)
  final double _arenaWidth = 400;
  final double _arenaHeight = 600;
  double _playerX = 200;
  final double _playerY = 520;

  @override
  void initState() {
    super.initState();
    _currentGun = availableGuns[GameData.selectedGunIndex];
    _currentAmmo = _currentGun.maxAmmo;
    _spawnWave();

    // 60 FPS Game Loop
    _gameLoop = Timer.periodic(const Duration(milliseconds: 33), (timer) {
      _updateGame();
    });
  }

  @override
  void dispose() {
    _gameLoop.cancel();
    super.dispose();
  }

  void _spawnWave() {
    _enemies.clear();
    int enemyCount = 3 + _wave * 2;
    for (int i = 0; i < enemyCount; i++) {
      _enemies.add(_Enemy(
        x: 40 + _random.nextDouble() * 320,
        y: -50.0 - (_random.nextDouble() * 300),
        speed: 1.0 + (_wave * 0.2) + _random.nextDouble(),
        health: 50 + (_wave * 10),
        maxHealth: 50 + (_wave * 10),
      ));
    }
  }

  void _shoot() {
    if (_isReloading) return;
    if (_currentAmmo <= 0) {
      _reload();
      return;
    }

    setState(() {
      _currentAmmo--;
      _bullets.add(_Bullet(x: _playerX, y: _playerY - 20, damage: _currentGun.damage));
    });
  }

  void _reload() {
    if (_isReloading) return;
    setState(() {
      _isReloading = true;
    });
    Future.delayed(const Duration(milliseconds: 1200), () {
      if (mounted) {
        setState(() {
          _currentAmmo = _currentGun.maxAmmo;
          _isReloading = false;
        });
      }
    });
  }

  void _updateGame() {
    setState(() {
      // Update bullets
      for (int i = _bullets.length - 1; i >= 0; i--) {
        _bullets[i].y -= 15;
        if (_bullets[i].y < 0) {
          _bullets.removeAt(i);
        }
      }

      // Update enemies
      for (int i = _enemies.length - 1; i >= 0; i--) {
        _enemies[i].y += _enemies[i].speed;

        // Check collision with player
        if ((_enemies[i].x - _playerX).abs() < 30 && (_enemies[i].y - _playerY).abs() < 30) {
          _playerHp -= 10;
          _enemies.removeAt(i);
          if (_playerHp <= 0) {
            _gameOver();
          }
          continue;
        }

        // Check collision with bullets
        for (int b = _bullets.length - 1; b >= 0; b--) {
          if (i < _enemies.length &&
              (_enemies[i].x - _bullets[b].x).abs() < 25 &&
              (_enemies[i].y - _bullets[b].y).abs() < 25) {
            _enemies[i].health -= _bullets[b].damage;
            _bullets.removeAt(b);
            if (_enemies[i].health <= 0) {
              _score += 10;
              _enemies.removeAt(i);
            }
            break;
          }
        }
      }

      // Check wave clear
      if (_enemies.isEmpty) {
        _wave++;
        GameData.coins += 20;
        _spawnWave();
      }
    });
  }

  void _gameOver() {
    _gameLoop.cancel();
    if (_score > GameData.highScore) {
      GameData.highScore = _score;
    }
    GameData.save();

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => AlertDialog(
        title: const Text('Game Over'),
        content: Text('You survived up to Wave $_wave!\nScore: $_score'),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              Navigator.pop(context);
            },
            child: const Text('Main Menu'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Wave: $_wave | Score: $_score'),
        backgroundColor: const Color(0xFF1E1E24),
        actions: [
          Center(
            child: Padding(
              padding: const EdgeInsets.only(right: 16.0),
              child: Text('HP: $_playerHp%', style: const TextStyle(color: Colors.redAccent, fontWeight: FontWeight.bold)),
            ),
          ),
        ],
      ),
      body: GestureDetector(
        onPanUpdate: (details) {
          setState(() {
            _playerX += details.delta.dx;
            _playerX = _playerX.clamp(30.0, _arenaWidth - 30.0);
          });
        },
        child: Container(
          color: const Color(0xFF1A1A24),
          child: Stack(
            children: [
              // Enemies
              for (var enemy in _enemies)
                Positioned(
                  left: enemy.x - 20,
                  top: enemy.y - 20,
                  child: Column(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: const BoxDecoration(
                          color: Colors.greenAccent,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.android, size: 24, color: Colors.black),
                      ),
                    ],
                  ),
                ),

              // Bullets
              for (var bullet in _bullets)
                Positioned(
                  left: bullet.x - 3,
                  top: bullet.y - 10,
                  child: Container(
                    width: 6,
                    height: 16,
                    decoration: BoxDecoration(color: Colors.yellow, borderRadius: BorderRadius.circular(3)),
                  ),
                ),

              // Player
              Positioned(
                left: _playerX - 25,
                top: _playerY - 25,
                child: Container(
                  width: 50,
                  height: 50,
                  decoration: const BoxDecoration(
                    color: Colors.blueAccent,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(_currentGun.icon, color: Colors.white, size: 28),
                ),
              ),

              // Controls overlay at bottom
              Positioned(
                bottom: 24,
                left: 24,
                right: 24,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(backgroundColor: Colors.grey[800], padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
                      onPressed: _reload,
                      icon: const Icon(Icons.refresh),
                      label: Text(_isReloading ? 'RELOADING...' : 'RELOAD ($_currentAmmo/${_currentGun.maxAmmo})'),
                    ),
                    FloatingActionButton.large(
                      backgroundColor: Colors.red[700],
                      onPressed: _shoot,
                      child: const Icon(Icons.local_fire_department, size: 36),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

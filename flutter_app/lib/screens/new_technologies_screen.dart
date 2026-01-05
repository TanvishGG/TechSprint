import 'package:flutter/material.dart';
import '../services/advisor_service.dart';
import '../services/onboarding_storage_service.dart';

class NewTechnologiesScreen extends StatefulWidget {
  const NewTechnologiesScreen({super.key});

  @override
  State<NewTechnologiesScreen> createState() => _NewTechnologiesScreenState();
}

class _NewTechnologiesScreenState extends State<NewTechnologiesScreen> {
  final AdvisorService _advisorService = AdvisorService();
  final OnboardingStorageService _storageService = OnboardingStorageService();

  bool _isLoading = true;
  String? _error;
  List<dynamic>? _technologies;

  @override
  void initState() {
    super.initState();
    _loadTechnologies();
  }

  Future<void> _loadTechnologies() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final userData = await _storageService.getOnboardingData();
      final crop = userData['typesOfCrops'] ?? 'Rice';
      final location = userData['locality'] ?? 'India';
      final farmSize = userData['landArea'] ?? '2 acres';

      final newTech = await _advisorService.getNewTechnologies(
        crop: crop,
        location: location,
        farmSize: farmSize,
      );

      setState(() {
        _technologies = newTech;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F3F0),
      appBar: AppBar(
        backgroundColor: const Color(0xFFF5F3F0),
        elevation: 0,
        title: const Text(
          'New Technologies',
          style: TextStyle(
            color: Color(0xFF2D5016),
            fontWeight: FontWeight.w700,
          ),
        ),
        iconTheme: const IconThemeData(color: Color(0xFF2D5016)),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
          ? Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.error_outline, size: 48, color: Colors.red),
                  const SizedBox(height: 16),
                  Text(_error!, textAlign: TextAlign.center),
                  const SizedBox(height: 16),
                  ElevatedButton(
                    onPressed: _loadTechnologies,
                    child: const Text('Retry'),
                  ),
                ],
              ),
            )
          : RefreshIndicator(
              onRefresh: _loadTechnologies,
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildHeaderCard(),
                    const SizedBox(height: 20),
                    _buildTechContent(),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildHeaderCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF2D5016), Color(0xFF1A3A0F)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.lightbulb_outline, color: Colors.white, size: 32),
          SizedBox(height: 12),
          Text(
            'Latest Agricultural Technologies',
            style: TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w700,
            ),
          ),
          SizedBox(height: 8),
          Text(
            'Discover modern farming techniques and technologies to improve your yields.',
            style: TextStyle(color: Colors.white70, fontSize: 14),
          ),
        ],
      ),
    );
  }

  Widget _buildTechContent() {
    if (_technologies == null || _technologies!.isEmpty) {
      return _buildEmptyState();
    }

    return Column(
      children: _technologies!.asMap().entries.map((entry) {
        final tech = entry.value;
        final index = entry.key;
        if (tech is Map) {
          return _buildTechCard(
            tech['name']?.toString() ?? 'Technology ${index + 1}',
            tech['description']?.toString() ?? 'No description available',
            _getTechIcon(index),
          );
        }
        return _buildTechCard(
          'Technology ${index + 1}',
          tech.toString(),
          _getTechIcon(index),
        );
      }).toList(),
    );
  }

  IconData _getTechIcon(int index) {
    final icons = [
      Icons.agriculture,
      Icons.water_drop,
      Icons.solar_power,
      Icons.smart_toy,
      Icons.sensors,
      Icons.analytics,
    ];
    return icons[index % icons.length];
  }

  Widget _buildTechCard(String title, String description, IconData icon) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFF8db87a).withOpacity(0.2),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: const Color(0xFF2D5016), size: 24),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 16,
                      color: Color(0xFF2D5016),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    description,
                    style: const TextStyle(color: Colors.grey, fontSize: 14),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.lightbulb_outline, size: 64, color: Colors.grey[400]),
          const SizedBox(height: 16),
          const Text(
            'No technologies found',
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          const Text(
            'Complete your profile for personalized recommendations',
            style: TextStyle(color: Colors.grey),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
}

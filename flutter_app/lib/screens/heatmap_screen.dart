import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';
import '../providers/heatmap_provider.dart';
import '../providers/language_provider.dart';
import '../l10n/app_localizations.dart';

class HeatmapScreen extends StatefulWidget {
  const HeatmapScreen({super.key});

  @override
  State<HeatmapScreen> createState() => _HeatmapScreenState();
}

class _HeatmapScreenState extends State<HeatmapScreen> {
  String _selectedType = 'disease';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<HeatmapProvider>().loadLogs('disease');
      context.read<HeatmapProvider>().loadLogs('pest');
    });
  }

  @override
  Widget build(BuildContext context) {
    return Consumer2<HeatmapProvider, LanguageProvider>(
      builder: (context, heatmapProvider, languageProvider, child) {
        final localizations = AppLocalizations.of(context)!;
        final logs = _selectedType == 'disease'
            ? heatmapProvider.diseaseLogs
            : heatmapProvider.pestLogs;

        return Scaffold(
          appBar: AppBar(
            title: const Text('Heatmap'),
            actions: [
              DropdownButton<String>(
                value: _selectedType,
                onChanged: (String? newValue) {
                  if (newValue != null) {
                    setState(() {
                      _selectedType = newValue;
                    });
                  }
                },
                items: <String>['disease', 'pest']
                    .map<DropdownMenuItem<String>>((String value) {
                      return DropdownMenuItem<String>(
                        value: value,
                        child: Text(
                          value == 'disease'
                              ? (localizations.diseaseDetection)
                              : (localizations.pestDetection),
                          style: const TextStyle(color: Colors.black),
                        ),
                      );
                    })
                    .toList(),
                underline: Container(),
                icon: const Icon(Icons.arrow_drop_down, color: Colors.white),
                selectedItemBuilder: (BuildContext context) {
                  return <String>['disease', 'pest'].map((String value) {
                    return Center(
                      child: Text(
                        value == 'disease'
                            ? (localizations.diseaseDetection)
                            : (localizations.pestDetection),
                        style: const TextStyle(color: Colors.white),
                      ),
                    );
                  }).toList();
                },
              ),
              const SizedBox(width: 16),
            ],
          ),
          body: FlutterMap(
            options: MapOptions(
              center: const LatLng(20.5937, 78.9629),
              zoom: 5.0,
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.krishisakhi.app',
              ),
              MarkerLayer(
                markers: logs
                    .map((log) {
                      final loc = log['location'];
                      if (loc != null &&
                          loc['lat'] != null &&
                          loc['long'] != null) {
                        return Marker(
                          point: LatLng(loc['lat'], loc['long']),
                          width: 40,
                          height: 40,
                          child: Icon(
                            Icons.location_on,
                            color: _selectedType == 'disease'
                                ? Colors.red
                                : Colors.orange,
                            size: 40,
                          ),
                        );
                      }
                      return null;
                    })
                    .whereType<Marker>()
                    .toList(),
              ),
            ],
          ),
        );
      },
    );
  }
}

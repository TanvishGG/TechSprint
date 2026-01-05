import 'package:flutter/material.dart';
import '../services/heatmap_service.dart';

class HeatmapProvider with ChangeNotifier {
  final HeatmapService _heatmapService = HeatmapService();

  List<dynamic> _diseaseLogs = [];
  List<dynamic> _pestLogs = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<dynamic> get diseaseLogs => _diseaseLogs;
  List<dynamic> get pestLogs => _pestLogs;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> loadLogs(String type) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final logs = await _heatmapService.getLogs(type);
      if (type == 'disease') {
        _diseaseLogs = logs;
      } else if (type == 'pest') {
        _pestLogs = logs;
      }
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}

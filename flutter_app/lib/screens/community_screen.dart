import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/community_provider.dart';
import '../providers/language_provider.dart';
import '../l10n/app_localizations.dart';

class CommunityScreen extends StatefulWidget {
  const CommunityScreen({super.key});

  @override
  State<CommunityScreen> createState() => _CommunityScreenState();
}

class _CommunityScreenState extends State<CommunityScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<CommunityProvider>().loadPosts();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Consumer2<CommunityProvider, LanguageProvider>(
      builder: (context, communityProvider, languageProvider, child) {
        final localizations = AppLocalizations.of(context)!;

        return Scaffold(
          appBar: AppBar(title: const Text('Community')),
          body: communityProvider.isLoading
              ? const Center(child: CircularProgressIndicator())
              : communityProvider.posts.isEmpty
              ? const Center(child: Text('No posts found'))
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: communityProvider.posts.length,
                  separatorBuilder: (context, index) =>
                      const SizedBox(height: 16),
                  itemBuilder: (context, index) {
                    final post = communityProvider.posts[index];
                    return Card(
                      elevation: 2,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                CircleAvatar(
                                  backgroundImage:
                                      post['authorPhoto'] != null &&
                                          post['authorPhoto'].isNotEmpty
                                      ? NetworkImage(post['authorPhoto'])
                                      : null,
                                  child:
                                      post['authorPhoto'] == null ||
                                          post['authorPhoto'].isEmpty
                                      ? const Icon(Icons.person)
                                      : null,
                                ),
                                const SizedBox(width: 12),
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      post['authorName'] ?? 'Anonymous',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    Text(
                                      post['timestamp'] != null
                                          ? DateTime.parse(
                                              post['timestamp'],
                                            ).toLocal().toString().split('.')[0]
                                          : '',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: Colors.grey,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            Text(
                              post['title'] ?? '',
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(post['content'] ?? ''),
                            const SizedBox(height: 16),
                            Row(
                              children: [
                                const Icon(Icons.thumb_up_outlined, size: 20),
                                const SizedBox(width: 4),
                                Text('${post['likes'] ?? 0}'),
                                const SizedBox(width: 24),
                                const Icon(Icons.comment_outlined, size: 20),
                                const SizedBox(width: 4),
                                Text('${post['comments'] ?? 0}'),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
          floatingActionButton: FloatingActionButton(
            onPressed: () => _showCreatePostDialog(context, localizations),
            child: const Icon(Icons.add),
          ),
        );
      },
    );
  }

  void _showCreatePostDialog(
    BuildContext context,
    AppLocalizations localizations,
  ) {
    final titleController = TextEditingController();
    final contentController = TextEditingController();

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Create Post'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: titleController,
              decoration: const InputDecoration(labelText: 'Title'),
            ),
            TextField(
              controller: contentController,
              decoration: const InputDecoration(labelText: 'Content'),
              maxLines: 3,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(localizations.cancel),
          ),
          ElevatedButton(
            onPressed: () async {
              if (titleController.text.isNotEmpty &&
                  contentController.text.isNotEmpty) {
                final success = await context
                    .read<CommunityProvider>()
                    .createPost(
                      titleController.text,
                      contentController.text,
                      [],
                    );
                if (success && mounted) {
                  Navigator.pop(context);
                }
              }
            },
            child: const Text('Post'),
          ),
        ],
      ),
    );
  }
}

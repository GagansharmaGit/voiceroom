export class RecordManager {
    private mediaRecorder: MediaRecorder | null = null;
    private chunks: Blob[] = [];
    private audioContext: AudioContext | null = null;
    private dest: MediaStreamAudioDestinationNode | null = null;
    private isRecording = false;

    constructor() { }

    startRecording(localStream: MediaStream, remoteStreams: MediaStream[]) {
        if (this.isRecording) return;

        try {
            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const destination = this.audioContext.createMediaStreamDestination();
            this.dest = destination;

            // Connect local stream
            if (this.audioContext) {
                const localSource = this.audioContext.createMediaStreamSource(localStream);
                localSource.connect(destination);

                // Connect all remote streams
                remoteStreams.forEach(stream => {
                    if (stream.getAudioTracks().length > 0 && this.audioContext) {
                        const remoteSource = this.audioContext.createMediaStreamSource(stream);
                        remoteSource.connect(destination);
                    }
                });
            }

            this.mediaRecorder = new MediaRecorder(destination.stream, {
                mimeType: 'audio/webm;codecs=opus'
            });
            this.chunks = [];

            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    this.chunks.push(e.data);
                }
            };

            this.mediaRecorder.start();
            this.isRecording = true;
            console.log("⏺️ Recording started...");
        } catch (err) {
            console.error("Failed to start recording:", err);
        }
    }

    async stopRecording(): Promise<Blob | null> {
        if (!this.isRecording || !this.mediaRecorder) return null;

        return new Promise((resolve) => {
            this.mediaRecorder!.onstop = () => {
                const blob = new Blob(this.chunks, { type: "audio/webm" });
                this.isRecording = false;
                this.cleanup();
                resolve(blob);
            };

            this.mediaRecorder!.stop();
            console.log("⏹️ Recording stopped.");
        });
    }

    private cleanup() {
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
        this.dest = null;
        this.mediaRecorder = null;
        this.chunks = [];
    }

    getIsRecording() {
        return this.isRecording;
    }
}

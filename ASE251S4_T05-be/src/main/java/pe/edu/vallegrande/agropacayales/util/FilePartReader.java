package pe.edu.vallegrande.agropacayales.util;

import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.codec.multipart.FilePart;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import reactor.core.publisher.Mono;

public final class FilePartReader {

    private static final String EMPTY_FILE_MESSAGE = "El archivo está vacío.";

    private FilePartReader() {
    }

    public static Mono<byte[]> readBytes(FilePart filePart) {
        return DataBufferUtils.join(filePart.content())
                .map(dataBuffer -> {
                    byte[] fileBytes = new byte[dataBuffer.readableByteCount()];
                    dataBuffer.read(fileBytes);
                    DataBufferUtils.release(dataBuffer);
                    return fileBytes;
                })
                .switchIfEmpty(Mono.error(new BusinessValidationException(EMPTY_FILE_MESSAGE)));
    }
}
